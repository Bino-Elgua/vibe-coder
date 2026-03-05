import { v4 as uuidv4 } from 'crypto';
import archiver from 'archiver';
import fs from 'fs-extra';
import path from 'path';
import { createWriteStream } from 'fs';

export function generateBuildId(): string {
  return `build-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function zipProject(projectDir: string): Promise<string> {
  const downloadDir = path.join(path.dirname(projectDir), '../downloads');
  await fs.ensureDir(downloadDir);

  const zipFilename = `project-${Date.now()}.zip`;
  const zipPath = path.join(downloadDir, zipFilename);

  return new Promise((resolve, reject) => {
    const output = createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`✓ Zipped project: ${zipPath} (${archive.pointer()} bytes)`);
      resolve(zipPath);
    });

    archive.on('error', (err) => {
      reject(err);
    });

    archive.pipe(output);
    archive.directory(projectDir, false);
    archive.finalize();
  });
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
