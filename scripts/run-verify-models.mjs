import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const cacheDir = path.join(process.cwd(), 'node_modules', '.cache');
fs.mkdirSync(cacheDir, { recursive: true });
const outFile = path.join(cacheDir, 'verify-models.mjs');
void os;

await build({
  entryPoints: ['scripts/verify-models.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outFile,
  external: ['jszip', 'three'],
  logLevel: 'silent',
});

try {
  execFileSync('node', [outFile], { stdio: 'inherit' });
} finally {
  fs.rmSync(outFile, { force: true });
}
