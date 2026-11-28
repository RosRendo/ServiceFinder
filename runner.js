const { spawn } = require('child_process');
const path = require('path');

const isWin = process.platform === 'win32';
const pnpmCmd = isWin ? 'pnpm.cmd' : 'pnpm';

console.log('========================================================');
console.log('  Service Finder Control (Docker Services + Next.js UI)');
console.log('========================================================');
console.log('  🐳 Docker Backend: http://localhost:5000 (API & DBs)');
console.log('  🌐 Frontend UI:    http://localhost:3000');
console.log('--------------------------------------------------------\n');

// 1. Launch Docker Compose (NestJS Backend + Postgres + Redis)
const docker = spawn('docker', ['compose', 'up'], {
  cwd: __dirname,
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: isWin,
});

docker.stdout?.on('data', (d) => {
  const lines = d.toString().split(/\r?\n/).filter(Boolean);
  for (const line of lines) console.log('[Docker/API] ' + line);
});
docker.stderr?.on('data', (d) => {
  const lines = d.toString().split(/\r?\n/).filter(Boolean);
  for (const line of lines) console.error('[Docker/API] ' + line);
});

// 2. Launch Frontend (Next.js on port 3000)
const frontend = spawn(pnpmCmd, ['--dir', 'frontend', 'dev'], {
  cwd: __dirname,
  stdio: ['ignore', 'pipe', 'pipe'],
  shell: isWin,
});

frontend.stdout?.on('data', (d) => {
  const lines = d.toString().split(/\r?\n/).filter(Boolean);
  for (const line of lines) console.log('[UI] ' + line);
});
frontend.stderr?.on('data', (d) => {
  const lines = d.toString().split(/\r?\n/).filter(Boolean);
  for (const line of lines) console.error('[UI Error] ' + line);
});

// Graceful cleanup
function shutdown() {
  try { if (docker && !docker.killed) docker.kill(); } catch {}
  try { if (frontend && !frontend.killed) frontend.kill(); } catch {}
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', shutdown);

