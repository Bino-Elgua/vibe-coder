import fs from 'fs-extra';
import path from 'path';

export interface CompletionCheck {
  isComplete: boolean;
  feedback: string;
  score: number;
  testsPass: boolean;
  features: string[];
}

export function checkCompletion(
  projectDir: string,
  ampResponse: string,
  iteration: number
): CompletionCheck {
  const response = ampResponse.toLowerCase();
  
  // Check for success indicators
  const testsPass = 
    response.includes('all tests pass') ||
    response.includes('tests passed') ||
    response.includes('✓') ||
    response.includes('passing');

  const hasErrors = 
    response.includes('error') ||
    response.includes('failed') ||
    response.includes('issue') ||
    response.includes('problem');

  const isComplete = testsPass && !hasErrors && iteration >= 2;

  let score = 0;
  let feedback = '';

  if (testsPass) {
    score += 50;
    feedback += 'Tests passing. ';
  } else {
    feedback += 'Fix failing tests. ';
  }

  if (!hasErrors) {
    score += 30;
    feedback += 'No major errors detected. ';
  } else {
    feedback += 'Review and fix errors. ';
  }

  if (hasPackageJson(projectDir)) {
    score += 10;
    feedback += 'Project structure valid. ';
  }

  if (hasSrcFiles(projectDir)) {
    score += 10;
    feedback += 'Source files created. ';
  }

  return {
    isComplete,
    feedback,
    score: Math.min(score, 100),
    testsPass,
    features: extractFeatures(ampResponse),
  };
}

function hasPackageJson(projectDir: string): boolean {
  return fs.existsSync(path.join(projectDir, 'package.json'));
}

function hasSrcFiles(projectDir: string): boolean {
  const srcDir = path.join(projectDir, 'src');
  if (!fs.existsSync(srcDir)) return false;
  const files = fs.readdirSync(srcDir);
  return files.length > 0;
}

function extractFeatures(response: string): string[] {
  const features: string[] = [];
  
  // Look for common patterns
  if (response.includes('react') || response.includes('vue') || response.includes('svelte')) {
    features.push('Frontend Framework');
  }
  if (response.includes('api') || response.includes('express') || response.includes('fastapi')) {
    features.push('Backend API');
  }
  if (response.includes('database') || response.includes('postgres') || response.includes('mongodb')) {
    features.push('Database');
  }
  if (response.includes('auth') || response.includes('jwt')) {
    features.push('Authentication');
  }
  if (response.includes('test') || response.includes('jest')) {
    features.push('Testing');
  }

  return features;
}

export function parseAmpEvents(event: any): any {
  // Process different event types from Amp SDK
  switch (event.type) {
    case 'text':
      return { type: 'log', content: event.content };
    case 'tool_call':
      return { type: 'tool', tool: event.toolName, args: event.args };
    case 'error':
      return { type: 'error', message: event.message };
    default:
      return event;
  }
}
