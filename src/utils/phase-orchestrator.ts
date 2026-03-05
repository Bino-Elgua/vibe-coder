/**
 * Phase-Based Orchestrator
 * Core workflow management for PDR cycle with swarmide2 patterns
 */

export type PhaseName = 'planning' | 'building' | 'testing' | 'refining' | 'optimization';
export type PhaseStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

export interface Phase {
  id: number;
  name: PhaseName;
  status: PhaseStatus;
  startTime?: Date;
  endTime?: Date;
  duration?: number;
  output?: string;
  errors?: string[];
  metrics?: {
    cost: number;
    tokens: number;
    iterations: number;
  };
  proposals?: PhaseProposal[];
}

export interface PhaseProposal {
  agentId: string;
  content: string;
  score?: number;
  timestamp: Date;
}

export interface PhaseConfig {
  maxDuration?: number;
  retryOnFail?: boolean;
  maxRetries?: number;
  continueOnError?: boolean;
}

export class PhaseOrchestrator {
  private phases: Phase[] = [];
  private currentPhaseIndex = 0;
  private config: PhaseConfig = {
    maxDuration: 600000, // 10 minutes
    retryOnFail: true,
    maxRetries: 3,
    continueOnError: false
  };

  constructor(config: Partial<PhaseConfig> = {}) {
    this.config = { ...this.config, ...config };
    this.initializePhases();
  }

  private initializePhases() {
    this.phases = [
      { id: 1, name: 'planning', status: 'pending', proposals: [] },
      { id: 2, name: 'building', status: 'pending', proposals: [] },
      { id: 3, name: 'testing', status: 'pending', proposals: [] },
      { id: 4, name: 'refining', status: 'pending', proposals: [] },
      { id: 5, name: 'optimization', status: 'pending', proposals: [] }
    ];
  }

  getCurrentPhase(): Phase {
    return this.phases[this.currentPhaseIndex];
  }

  getPhases(): Phase[] {
    return this.phases;
  }

  async executePhase(
    phaseHandler: (phase: Phase) => Promise<string>,
    onProgress?: (message: string) => void
  ): Promise<{ success: boolean; output: string; error?: string }> {
    const phase = this.getCurrentPhase();
    phase.status = 'running';
    phase.startTime = new Date();

    onProgress?.(`Starting ${phase.name} phase...`);

    let retries = 0;
    while (retries <= (this.config.maxRetries || 0)) {
      try {
        const output = await Promise.race([
          phaseHandler(phase),
          this.createTimeout(this.config.maxDuration || 600000)
        ]);

        phase.output = output;
        phase.endTime = new Date();
        phase.duration = phase.endTime.getTime() - phase.startTime!.getTime();
        phase.status = 'completed';

        onProgress?.(`${phase.name} phase completed in ${phase.duration}ms`);

        return { success: true, output };
      } catch (error) {
        retries++;
        const errorMsg = error instanceof Error ? error.message : String(error);

        if (retries <= (this.config.maxRetries || 0)) {
          onProgress?.(`${phase.name} phase failed. Retry ${retries}/${this.config.maxRetries}...`);
        } else {
          phase.status = 'failed';
          phase.errors = [errorMsg];
          phase.endTime = new Date();
          phase.duration = phase.endTime.getTime() - phase.startTime!.getTime();

          if (this.config.continueOnError) {
            onProgress?.(`${phase.name} phase failed but continuing...`);
            return { success: false, output: '', error: errorMsg };
          }

          return { success: false, output: '', error: errorMsg };
        }
      }
    }

    return { success: false, output: '', error: 'Max retries exceeded' };
  }

  addProposal(proposal: PhaseProposal) {
    const phase = this.getCurrentPhase();
    if (phase.proposals) {
      phase.proposals.push(proposal);
    }
  }

  getProposals(): PhaseProposal[] {
    return this.getCurrentPhase().proposals || [];
  }

  moveToNextPhase(): boolean {
    if (this.currentPhaseIndex < this.phases.length - 1) {
      this.currentPhaseIndex++;
      return true;
    }
    return false;
  }

  skipPhase() {
    const phase = this.getCurrentPhase();
    phase.status = 'skipped';
    this.moveToNextPhase();
  }

  getProgress(): number {
    const completed = this.phases.filter(p => p.status === 'completed').length;
    return Math.round((completed / this.phases.length) * 100);
  }

  getPhaseMetrics() {
    return this.phases.reduce((acc, phase) => ({
      ...acc,
      [phase.name]: {
        status: phase.status,
        duration: phase.duration || 0,
        cost: phase.metrics?.cost || 0,
        tokens: phase.metrics?.tokens || 0
      }
    }), {});
  }

  private createTimeout(ms: number): Promise<never> {
    return new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Phase timeout after ${ms}ms`)), ms)
    );
  }

  reset() {
    this.initializePhases();
    this.currentPhaseIndex = 0;
  }
}

export const createPhaseOrchestrator = (config?: Partial<PhaseConfig>) => {
  return new PhaseOrchestrator(config);
};
