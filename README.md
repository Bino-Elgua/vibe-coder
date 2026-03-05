# Vibe Coder

**AI-powered app generator using Amp SDK with intelligent PDR (Plan-Design-Refine) orchestration.**

Build production-ready applications from natural language prompts. Vibe Coder handles planning, implementation, testing, and refinement autonomously using the Amp SDK.

## Features

- 🤖 **Autonomous App Building** - Amp handles entire PDR cycle
- 🔄 **Iterative Refinement** - Continues until tests pass and features match spec
- 📊 **Real-time Progress** - Live streaming of build events and completion status
- 📦 **Production Ready** - Generated apps include tests, proper structure, documentation
- 🎯 **Multi-stack Support** - React, Vue, Node.js, Python, and more

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- AMP_API_KEY (get from [ampcode.com](https://ampcode.com))

### Installation

```bash
# Clone/create project
cd vibe-coder

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env and add your AMP_API_KEY
```

### Development

```bash
# Start both server and client in parallel
npm run dev

# Or start them separately:
# Terminal 1: npm run server:dev
# Terminal 2: npm run client:dev
```

Open http://localhost:5173 in your browser.

### Build

```bash
npm run build
```

## How It Works

```
User Prompt → Backend (Amp SDK)
            ↓
         Plan Phase → Code Phase → Test Phase → Refine Phase (loop)
            ↓
         Checks: Tests pass? Features match? Quality OK?
            ↓
         YES → Zip & Download
         NO → Iterate with feedback
```

### PDR Cycle

1. **Plan** - Amp analyzes requirements, structures the project
2. **Design/Code** - Implements all features with best practices
3. **Test** - Writes tests, runs them, fixes failures
4. **Refine** - Improves based on feedback (max 5 iterations)

## Architecture

```
vibe-coder/
├── src/
│   ├── server.ts           # Express server
│   ├── api/
│   │   ├── build.ts        # Main build orchestrator loop
│   │   └── status.ts       # Status tracking endpoint
│   ├── prompts/
│   │   └── orchestrator.ts # PDR prompts
│   ├── utils/
│   │   ├── helpers.ts      # Build ID, zipping, etc.
│   │   └── completion.ts   # Test detection & success logic
│   └── client/
│       ├── App.tsx         # Main React component
│       ├── index.tsx       # Entry point
│       └── components/     # UI components
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── package.json
└── .env.example
```

## Key Components

### Backend

- **`build.ts`** - Main loop handling Amp SDK calls, session continuation, streaming
- **`completion.ts`** - Detects success via test results, error counts, feature matching
- **`orchestrator.ts`** - PDR prompts (planning, coding, refinement)

### Frontend

- **`App.tsx`** - Main coordinator, SSE stream consumption
- **`PromptInput.tsx`** - User prompt entry + examples
- **`BuildProgress.tsx`** - Phase tracking, stats, progress bar
- **`EventLog.tsx`** - Real-time event display
- **`DownloadWidget.tsx`** - Download link when build complete

## API

### POST /api/build

Start a new app build.

**Request:**
```json
{
  "prompt": "Build a React todo app with localStorage"
}
```

**Response:** Server-Sent Events (SSE) stream with events:
- `init` - Build started
- `iteration_start` - New iteration begun
- `amp_event` - Raw Amp SDK events (text, tool calls, etc.)
- `completion_check` - Test results + quality score
- `success` - Build complete with download link
- `error` - Build failed

**Example Usage:**
```typescript
const response = await fetch('/api/build', {
  method: 'POST',
  body: JSON.stringify({ prompt: 'Build a React app...' }),
});

for await (const event of response.body) {
  console.log(event);
}
```

## Configuration

### Environment Variables

```bash
AMP_API_KEY=sgamp_xxxxx          # Required: Amp SDK key
NODE_ENV=development              # development or production
SERVER_PORT=3001                  # Backend port
CLIENT_PORT=5173                  # Frontend (Vite) port
TEMP_BUILD_DIR=/tmp/vibe-builds   # Where to store projects
```

## Customization

### Prompts

Edit `src/prompts/orchestrator.ts` to customize:
- Planning instructions
- Coding standards
- Testing expectations
- Refinement feedback

### Completion Logic

Modify `src/utils/completion.ts` to change:
- Success criteria (e.g., code coverage threshold)
- Feature detection
- Error detection

### UI

All components in `src/client/components/` can be customized:
- Colors: Check `tailwind.config.js` and `index.css`
- Phases: Edit `PHASES` array in `BuildProgress.tsx`
- Event rendering: Extend `EventLog.tsx`

## Deployment

### Vercel (Recommended)

```bash
# Vercel will auto-detect Next.js
# For Express backend: Use serverless functions or containers
vercel deploy
```

### Docker

```dockerfile
FROM node:20
WORKDIR /app
COPY . .
RUN npm install && npm run build
ENV AMP_API_KEY=${AMP_API_KEY}
CMD ["npm", "run", "start"]
```

### Manual (Node.js)

```bash
npm run build
NODE_ENV=production node dist/server.js
```

## Troubleshooting

**Build hangs?**
- Check AMP_API_KEY is valid
- Verify Amp API is accessible
- Check server logs for errors

**Tests not detected?**
- Amp may not be running tests automatically
- Add explicit test instructions in prompts
- Check `completion.ts` patterns

**Download link 404?**
- Ensure `TEMP_BUILD_DIR` and `downloads/` directories exist
- Check file permissions
- Verify zip was created successfully

## Cost Estimates

Amp SDK uses pay-as-you-go credits. Approximate costs per build:

| App Type | Iterations | Est. Cost |
|----------|-----------|-----------|
| Simple React app | 2 | $0.20-0.50 |
| Full-stack API | 3-4 | $0.50-1.50 |
| Complex app | 5 | $1.00-3.00 |

Check [ampcode.com/pricing](https://ampcode.com/pricing) for latest rates.

## Next Steps

- [ ] Add persistent build history (database)
- [ ] Implement user authentication
- [ ] Add cost estimation & tracking
- [ ] Support for team collaboration
- [ ] Preview/demo server for built apps
- [ ] GitHub integration for auto-push
- [ ] Build templates/starters
- [ ] Web-based code editor

## Contributing

Issues and PRs welcome! This is an open-source wrapper around Amp SDK.

## License

MIT

---

**Made with ❤️ using [Amp](https://ampcode.com)**
