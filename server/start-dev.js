import { spawn } from 'node:child_process';

const api = spawn(process.execPath, ['server/index.js'], {
  stdio: 'inherit',
  env: process.env
});

const vite = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', '--port', '5173', '--strictPort'],
  { stdio: 'inherit', shell: process.platform === 'win32', env: process.env }
);

const cleanup = () => {
  api.kill();
  vite.kill();
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
