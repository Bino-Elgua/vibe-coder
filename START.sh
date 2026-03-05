#!/bin/bash

# Vibe Coder Startup Script

echo "🚀 Vibe Coder - Starting up..."
echo ""

# Check for .env
if [ ! -f .env ]; then
  echo "⚠️  .env file not found. Creating from .env.example..."
  cp .env.example .env
  echo "✓ Created .env - please edit and add your AMP_API_KEY"
  echo ""
fi

# Create necessary directories
mkdir -p /tmp/vibe-builds downloads

echo "📦 Installing dependencies..."
npm install --silent

echo "✓ Dependencies installed"
echo ""

# Check Node version
NODE_V=$(node -v)
echo "✓ Node.js $NODE_V"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎯 Ready to build!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "To start development:"
echo "  npm run dev"
echo ""
echo "Then open http://localhost:5173 in your browser"
echo ""
