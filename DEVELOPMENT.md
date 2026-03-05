# Development Guide - Vibe Coder

## Project Structure

```
vibe-coder/
├── src/
│   ├── server.ts                 # Express server entry point
│   ├── api/
│   │   ├── build.ts              # Main build orchestrator (PDR loop)
│   │   └── status.ts             # Status endpoint (future)
│   ├── amp-sdk-mock.ts           # Mock Amp SDK for dev (replace with real)
│   ├── prompts/
│   │   └── orchestrator.ts       # PDR prompts (plan, code, refine)
│   ├── utils/
│   │   ├── helpers.ts            # Build ID gen, zipping, formatting
│   │   └── completion.ts         # Test detection & success logic
│   └── client/
│       ├── index.tsx             # React entry point
│       ├── App.tsx               # Main component & stream handler
│       ├── index.css             # Global styles
│       └── components/
│           ├── PromptInput.tsx   # User input + examples
│           ├── BuildProgress.tsx # Phase tracking
│           ├── EventLog.tsx      # Real-time log
│           └── DownloadWidget.tsx # Download link
├── index.html                    # HTML template
├── vite.config.ts               # Vite configuration
├── tsconfig.json                # TypeScript config
├── tailwind.config.js           # Tailwind config
├── postcss.config.js            # PostCSS config
├── package.json                 # Dependencies
├── .env.example                 # Environment template
├── .gitignore
├── README.md                    # User documentation
└── DEVELOPMENT.md               # This file
```

## Core Flow

### 1. User Submits Prompt (Frontend)

```tsx
// PromptInput.tsx
User types: "Build a React todo app"
                ↓
        handleSubmit()
                ↓
        fetch('/api/build', { method: 'POST', body: { prompt } })
```

### 2. Server Receives Request (Backend)

```typescript
// server.ts
app.post('/api/build', buildHandler)
                ↓
        // build.ts
        Creates temp project directory
        Initializes .gitignore
        Sets up SSE response (Server-Sent Events)
        Calls runBuildLoop()
```

### 3. PDR Loop Executes (Amp SDK)

```typescript
// build.ts - runBuildLoop()
while (iterations < maxIterations && !complete) {
  // PLAN: Initial prompt with planning, design, test phases
  // or REFINE: Continuation prompt based on feedback
  
  const stream = await execute(ampPrompt, {
    cwd: projectDir,
    stream: true,
    continueThread: threadId  // Maintains context across iterations
  });
  
  for await (const event of stream) {
    // Send to client via SSE: res.write(`data: ${JSON.stringify(event)}\n\n`)
  }
  
  // Check completion: tests pass? features match? errors?
  const completion = checkCompletion(projectDir, ampResponse, iteration);
  
  if (completion.isComplete) break;
  else continue with refinement;
}
```

### 4. Client Consumes Stream (Frontend)

```typescript
// App.tsx
const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const event = JSON.parse(line.slice(6));
      setEvents([...events, event]); // Update UI
      
      if (event.download) {
        setDownloadLink(event.download); // Show download widget
      }
    }
  }
}
```

## Customization

### Adding Custom Prompts

Edit `src/prompts/orchestrator.ts`:

```typescript
export function buildProjectPrompt(userPrompt: string): string {
  return `
    You are a Python expert.
    
    User request: "${userPrompt}"
    
    INSTRUCTIONS:
    1. Analyze requirements
    2. Create project structure
    3. Implement all features
    4. Write tests
    5. Verify everything works
    
    Be thorough and autonomous.
  `;
}
```

### Adjusting Success Criteria

Edit `src/utils/completion.ts`:

```typescript
export function checkCompletion(projectDir, ampResponse, iteration) {
  const testsPass = ampResponse.includes('tests passed');
  const noErrors = !ampResponse.includes('error');
  const iterationsEnough = iteration >= 3;  // <-- Change threshold
  
  const isComplete = testsPass && noErrors && iterationsEnough;
  // ...
}
```

### Changing Phases

Edit `src/client/components/BuildProgress.tsx`:

```typescript
const PHASES = [
  { key: 'init', label: 'Initialization', icon: '⚙️' },
  { key: 'analysis', label: 'Analysis', icon: '🔍' },
  { key: 'building', label: 'Building', icon: '🏗️' },
  { key: 'testing', label: 'Testing', icon: '🧪' },
  { key: 'complete', label: 'Complete', icon: '✅' },
];
```

### UI Customization

**Colors:** `src/client/index.css` and `tailwind.config.js`

```css
/* index.css */
:root {
  --color-primary: #a855f7;  /* Purple */
  --color-success: #22c55e;  /* Green */
}
```

**Layout:** Edit components in `src/client/components/`

## Testing Locally

### Without Real Amp SDK

The mock SDK (`amp-sdk-mock.ts`) provides realistic event simulation:

```bash
npm run dev
# Opens http://localhost:5173
# Submit a prompt
# Watch mock events stream in real-time
```

### With Real Amp SDK

1. Install the real SDK:
```bash
npm install @sourcegraph/amp-sdk
```

2. Update `src/api/build.ts`:
```typescript
import { execute } from '@sourcegraph/amp-sdk';
```

3. Set environment variables:
```bash
export AMP_API_KEY=sgamp_xxxxx
export USE_REAL_AMP=true
npm run dev
```

## Common Development Tasks

### Adding a New Component

1. Create file: `src/client/components/MyComponent.tsx`
2. Import in `App.tsx`:
```typescript
import { MyComponent } from './components/MyComponent';
```
3. Use in JSX:
```tsx
<MyComponent events={events} />
```

### Adding a New API Endpoint

1. Create file: `src/api/myendpoint.ts`
2. Export handler function
3. Register in `server.ts`:
```typescript
import { myHandler } from './api/myendpoint.js';
app.get('/api/myendpoint', myHandler);
```

### Modifying Build Logic

Edit `src/api/build.ts`:

- Change `maxIterations` (line ~40)
- Modify prompts before `execute()` call
- Add new event types before `res.write()`
- Implement status tracking in `activeSessions` map

### Debugging

Enable verbose logging:

```bash
DEBUG=* npm run dev
```

Check browser console (F12) for frontend errors.

Server logs print to terminal where `npm run dev` was executed.

## Performance Tips

1. **Streaming:** SSE automatically streams large responses—no buffering
2. **Caching:** Add caching for common prompts in `orchestrator.ts`
3. **Compression:** Enable gzip in Express (add middleware)
4. **Cleanup:** Delete old builds from `/tmp/vibe-builds` periodically

## Troubleshooting Development

| Issue | Solution |
|-------|----------|
| `EADDRINUSE` port 3001 | Kill process: `lsof -ti:3001 \| xargs kill -9` |
| Build hangs | Check `ampResponse` length in `checkCompletion()` |
| Tests not detecting | Update patterns in `checkCompletion()` |
| Download 404 | Ensure `downloads/` directory exists |
| TypeScript errors | Run `npm run type-check` to see all issues |

## Next Development Phases

### Phase 2: Persistence
- [ ] Add SQLite/PostgreSQL for build history
- [ ] Implement user authentication
- [ ] Store build metadata and results

### Phase 3: Advanced Features
- [ ] Parallel sub-agent builds (UI + backend simultaneously)
- [ ] Git integration (auto-push to GitHub)
- [ ] Cost estimation & tracking UI
- [ ] Build templates/starter packs
- [ ] Web-based code editor with preview

### Phase 4: Production
- [ ] Implement proper error handling/recovery
- [ ] Add rate limiting
- [ ] Setup analytics
- [ ] Deploy to production hosting
- [ ] Setup CI/CD pipeline

## Resources

- [Amp Manual](https://ampcode.com/manual)
- [Amp SDK Docs](https://ampcode.com/manual/sdk)
- [React Docs](https://react.dev)
- [Vite Guide](https://vitejs.dev/guide/)
- [Tailwind CSS](https://tailwindcss.com/docs)

---

Happy building! 🚀
