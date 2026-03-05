/**
 * Mock Amp SDK for development
 * Replace with real @sourcegraph/amp-sdk when available
 */

export interface AmpOptions {
  cwd: string;
  stream?: boolean;
  continueThread?: string;
  [key: string]: any;
}

export interface AmpEvent {
  type: string;
  content?: string;
  message?: string;
  threadId?: string;
  [key: string]: any;
}

let eventId = 0;

async function* mockStream(prompt: string): AsyncGenerator<AmpEvent> {
  // Simulate Amp's response
  const phases = [
    { type: 'text', content: '📋 PHASE 1: ANALYZING REQUIREMENTS\n\nParsing your request...' },
    { type: 'text', content: '✓ Tech stack identified: Node.js + React\n✓ Key features: CRUD operations, persistence\n✓ Success criteria: All tests passing' },
    { type: 'text', content: '\n🏗️  PHASE 2: BUILDING APPLICATION\n\nCreating project structure...' },
    { type: 'text', content: '✓ Created src/\n✓ Created package.json with dependencies\n✓ Implemented core components' },
    { type: 'text', content: '\n🧪 PHASE 3: TESTING & VERIFICATION\n\nRunning test suite...' },
    { type: 'text', content: '✓ All tests passing (15/15)\n✓ Code coverage: 92%\n✓ No lint errors' },
    { type: 'text', content: '\n✨ BUILD COMPLETE!\n\nYour app is production-ready.' },
  ];

  for (const phase of phases) {
    yield phase;
    await new Promise((r) => setTimeout(r, 500)); // Simulate processing time
  }

  yield {
    type: 'thread_id',
    threadId: `thread-${Date.now()}`,
  };
}

export async function execute(prompt: string, options: AmpOptions): Promise<AsyncIterable<AmpEvent>> {
  console.log(`[Amp Mock] Executing with prompt: ${prompt.slice(0, 100)}...`);
  console.log(`[Amp Mock] Options:`, options);

  return mockStream(prompt);
}

export default { execute };
