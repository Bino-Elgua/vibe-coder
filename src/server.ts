import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs-extra';
import { fileURLToPath } from 'url';
import { buildHandler } from './api/build.js';
import { statusHandler } from './api/status.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.SERVER_PORT || 3001;

app.use(cors());
app.use(express.json());

// Ensure directories exist
const buildDir = process.env.TEMP_BUILD_DIR || '/tmp/vibe-builds';
fs.ensureDirSync(buildDir);
fs.ensureDirSync(path.join(__dirname, '../downloads'));

// API Routes
app.post('/api/build', buildHandler);
app.get('/api/status/:buildId', statusHandler);

// Serve downloads
app.get('/downloads/:filename', (req, res) => {
  const filepath = path.join(__dirname, '../downloads', req.params.filename);
  if (fs.existsSync(filepath)) {
    res.download(filepath);
  } else {
    res.status(404).json({ error: 'File not found' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`✓ Vibe Coder server running on http://localhost:${PORT}`);
});
