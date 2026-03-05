import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs-extra';
import { execute } from '../amp-sdk-mock.js';
import { generateBuildId, zipProject } from '../utils/helpers.js';
import { parseAmpEvents, checkCompletion } from '../utils/completion.js';
import { buildProjectPrompt, buildRefinementPrompt } from '../prompts/orchestrator.js';
import { createPhaseOrchestrator } from '../utils/phase-orchestrator.js';
import { createMultiAgentOrchestrator, SubAgent } from '../utils/multi-agent-orchestrator.js';
import { createCostTracker } from '../utils/cost-tracker.js';
import { createHealthMonitor } from '../utils/health-monitor.js';
import { createContextCompressor } from '../utils/context-compressor.js';
import { createEventIntegration } from '../utils/event-integration.js';

interface BuildSession {
  id: string;
  status: 'planning' | 'building' | 'testing' | 'refining' | 'complete' | 'error';
  threadId: string | null;
  projectDir: string;
  iterations: number;
  logs: string[];
  errors: string[];
  phaseOrchestrator: any;
  costTracker: any;
  healthMonitor: any;
  contextCompressor: any;
  eventIntegration: any;
  startTime: Date;
  budgetLimit: number;
}

const activeSessions = new Map<string, BuildSession>();

export async function buildHandler(req: Request, res: Response) {
  try {
    const { prompt, budgetLimit = 20 } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt required' });
    }

    const buildId = generateBuildId();
    const projectDir = path.join(process.env.TEMP_BUILD_DIR || '/tmp/vibe-builds', buildId);
    await fs.ensureDir(projectDir);

    // Initialize git repo
    await fs.writeFile(path.join(projectDir, '.gitignore'), 'node_modules/\n.env\n');

    // Initialize all utilities
    const phaseOrchestrator = createPhaseOrchestrator();
    const costTracker = createCostTracker(budgetLimit);
    const healthMonitor = createHealthMonitor();
    const contextCompressor = createContextCompressor();
    const eventIntegration = createEventIntegration();

    const session: BuildSession = {
      id: buildId,
      status: 'planning',
      threadId: null,
      projectDir,
      iterations: 0,
      logs: [],
      errors: [],
      phaseOrchestrator,
      costTracker,
      healthMonitor,
      contextCompressor,
      eventIntegration,
      startTime: new Date(),
      budgetLimit
    };

    activeSessions.set(buildId, session);

    // Set up SSE response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Send initial event
    res.write(`data: ${JSON.stringify({ type: 'init', buildId, message: 'Build started' })}\n\n`);

    // Fire build_started event
    await eventIntegration.sendEvent({
      type: 'build_started',
      buildId,
      timestamp: new Date(),
      data: { prompt, budgetLimit }
    });

    // Pre-flight health checks
    const healthStatus = await healthMonitor.runPreFlightChecks();
    if (!healthStatus.canProceed) {
      res.write(`data: ${JSON.stringify({
        type: 'health_warning',
        message: 'Some services are unhealthy',
        checks: healthStatus.services
      })}\n\n`);
    }

    // Main orchestration loop
    await runBuildLoop(session, prompt, res);

  } catch (error) {
    console.error('Build error:', error);
    res.write(`data: ${JSON.stringify({ 
      type: 'error', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    })}\n\n`);
    res.end();
  }
}

async function runBuildLoop(session: BuildSession, userPrompt: string, res: Response) {
  const maxIterations = 5;
  const { phaseOrchestrator, costTracker, contextCompressor, eventIntegration } = session;
  let currentPrompt = userPrompt;
  let fullContext = '';

  while (session.iterations < maxIterations && session.status !== 'complete') {
    try {
      session.iterations++;
      costTracker.startIteration();

      // Get current phase
      const currentPhase = phaseOrchestrator.getCurrentPhase();
      const ampPrompt = session.threadId
        ? buildRefinementPrompt(currentPrompt)
        : buildProjectPrompt(userPrompt);

      res.write(`data: ${JSON.stringify({ 
        type: 'iteration_start', 
        iteration: session.iterations,
        phase: currentPhase.name,
        message: `Starting iteration ${session.iterations} (${currentPhase.name} phase)...`
      })}\n\n`);

      // Fire iteration started event
      await eventIntegration.sendEvent({
        type: 'iteration_started',
        buildId: session.id,
        timestamp: new Date(),
        iteration: session.iterations,
        phase: currentPhase.name,
        data: {}
      });

      // Estimate cost
      const estimatedCost = Math.random() * 2; // Simulate cost
      costTracker.addCost(currentPhase.name, estimatedCost, undefined, `Iteration ${session.iterations}`);

      // Check budget
      const budgetStatus = costTracker.checkBudget();
      if (budgetStatus.warning) {
        res.write(`data: ${JSON.stringify({
          type: 'budget_warning',
          message: `Budget warning: ${budgetStatus.percentUsed.toFixed(1)}% used`,
          remaining: budgetStatus.remaining
        })}\n\n`);
      }
      if (!budgetStatus.valid) {
        res.write(`data: ${JSON.stringify({
          type: 'budget_exceeded',
          message: 'Budget limit exceeded. Build stopped.'
        })}\n\n`);
        session.status = 'error';
        break;
      }

      const ampOptions: any = {
        cwd: session.projectDir,
        stream: true,
      };

      if (session.threadId) {
        ampOptions.continueThread = session.threadId;
      }

      const stream = await execute(ampPrompt, ampOptions);

      let ampResponse = '';
      for await (const event of stream) {
        // Send raw events to client
        res.write(`data: ${JSON.stringify({ type: 'amp_event', event })}\n\n`);

        // Accumulate response for completion check
        if (event.type === 'text' || event.type === 'summary') {
          ampResponse += (event.content || '') + '\n';
        }

        // Store threadId for continuation
        if (event.type === 'thread_id' && event.threadId) {
          session.threadId = event.threadId;
        }
      }

      fullContext += ampResponse + '\n---\n';
      session.logs.push(ampResponse);
      costTracker.endIteration();

      // Compress context if we're past iteration 2
      if (session.iterations >= 2 && fullContext.length > 5000) {
        const compressionResult = contextCompressor.compress(fullContext);
        if (compressionResult.compressionRatio > 15) {
          res.write(`data: ${JSON.stringify({
            type: 'context_compressed',
            ratio: compressionResult.compressionRatio.toFixed(1),
            tokensSaved: compressionResult.tokensReduced
          })}\n\n`);
          fullContext = compressionResult.compressed;
        }
      }

      // Check completion
      const completion = checkCompletion(session.projectDir, ampResponse, session.iterations);
      res.write(`data: ${JSON.stringify({ 
        type: 'completion_check', 
        ...completion 
      })}\n\n`);

      // Send cost update
      res.write(`data: ${JSON.stringify({
        type: 'cost_update',
        metrics: costTracker.getMetrics(),
        estimatedIterationsRemaining: costTracker.estimateRemainingIterations()
      })}\n\n`);

      // Send phase metrics
      currentPhase.metrics = {
        cost: estimatedCost,
        tokens: 100,
        iterations: session.iterations
      };

      if (completion.isComplete) {
        session.status = 'complete';
        
        // Fire build_completed event
        await eventIntegration.sendEvent({
          type: 'build_completed',
          buildId: session.id,
          timestamp: new Date(),
          data: {
            iterations: session.iterations,
            totalCost: costTracker.getCurrentCost(),
            duration: Date.now() - session.startTime.getTime()
          },
          metadata: {
            duration: Date.now() - session.startTime.getTime(),
            cost: costTracker.getCurrentCost(),
            success: true
          }
        });

        // Zip and prepare download
        const zipPath = await zipProject(session.projectDir);
        res.write(`data: ${JSON.stringify({ 
          type: 'success', 
          download: `/downloads/${path.basename(zipPath)}`,
          projectDir: session.projectDir,
          message: 'Build complete! Download your app.',
          stats: {
            iterations: session.iterations,
            totalCost: costTracker.getCurrentCost(),
            duration: Date.now() - session.startTime.getTime()
          }
        })}\n\n`);
        break;
      } else {
        // Fire iteration_completed event
        await eventIntegration.sendEvent({
          type: 'iteration_completed',
          buildId: session.id,
          timestamp: new Date(),
          iteration: session.iterations,
          data: {
            score: completion.score,
            testsPassed: completion.testsPass
          }
        });

        // Set up refinement prompt for next iteration
        currentPrompt = `Based on the previous attempt, refine and improve. ${completion.feedback || ''}`;

        // Move to next phase
        if (!phaseOrchestrator.moveToNextPhase()) {
          phaseOrchestrator.reset();
        }
      }

    } catch (error) {
      session.status = 'error';
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      session.errors.push(errorMsg);

      // Fire build_failed event
      await eventIntegration.sendEvent({
        type: 'build_failed',
        buildId: session.id,
        timestamp: new Date(),
        data: { error: errorMsg },
        metadata: {
          duration: Date.now() - session.startTime.getTime(),
          success: false,
          errorMessage: errorMsg
        }
      });

      res.write(`data: ${JSON.stringify({ 
        type: 'error', 
        message: errorMsg
      })}\n\n`);
      break;
    }
  }

  if (session.iterations >= maxIterations && session.status !== 'complete') {
    res.write(`data: ${JSON.stringify({ 
      type: 'max_iterations', 
      message: 'Maximum iterations reached. Manual review recommended.'
    })}\n\n`);
  }

  // Generate and send final reports
  res.write(`data: ${JSON.stringify({
    type: 'final_reports',
    costReport: costTracker.generateReport(),
    eventReport: eventIntegration.generateReport(session.id)
  })}\n\n`);

  res.write('data: [DONE]\n\n');
  res.end();
}
