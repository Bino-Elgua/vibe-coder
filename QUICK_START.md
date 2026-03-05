# Quick Start - Vibe Coder

Get building in 5 minutes.

## 1. Setup

```bash
# Clone or cd into vibe-coder
cd vibe-coder

# Install dependencies (one-time)
npm install

# Create .env from template
cp .env.example .env
```

## 2. Configure

Edit `.env` and set your Amp API key:

```bash
AMP_API_KEY=sgamp_your_key_here
```

Get your key from: [ampcode.com/settings](https://ampcode.com/settings)

## 3. Run

```bash
npm run dev
```

This starts:
- **Backend** (Express): http://localhost:3001
- **Frontend** (React/Vite): http://localhost:5173

## 4. Build

Open http://localhost:5173 and:

1. Enter a prompt: *"Build a React todo app"*
2. Click **Build Now**
3. Watch real-time progress in the log
4. Download when complete

## Common Prompts

```
"Build a React app with a todo list using localStorage"
"Create a Node.js REST API for a note-taking service"
"Build a Vue.js dashboard that fetches data from a mock API"
"Create a Python CLI tool for file organization"
"Build a Next.js blog with markdown support"
```

## Troubleshooting

**Build doesn't start?**
- Check AMP_API_KEY is set: `echo $AMP_API_KEY`
- Ensure port 3001 is free: `lsof -i :3001`
- Check server logs for errors

**UI not loading?**
- Confirm Vite server is running on 5173
- Try `npm run client:dev` in a separate terminal

**Download doesn't work?**
- Check `/tmp/vibe-builds/` and `downloads/` exist
- Verify file permissions

## Next Steps

- See [README.md](./README.md) for full documentation
- See [DEVELOPMENT.md](./DEVELOPMENT.md) for customization
- See [API.md](./API.md) for API reference
