import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const PORT = 5173;
const TARGET_URL = `http://localhost:${PORT}/`;
const OPEN_IF_RUNNING = process.argv.includes('--open-if-running');
const NO_WAIT = process.argv.includes('--detach');
const SKIP_BROWSER = process.argv.includes('--no-browser');

const NODE_DIR = path.dirname(process.execPath);
const CANDIDATE_NPM_CMD = path.join(NODE_DIR, 'npm.cmd');
const NPM_CMD = fs.existsSync(CANDIDATE_NPM_CMD) ? CANDIDATE_NPM_CMD : 'npm.cmd';

function buildChildEnv() {
  const currentPath = process.env.PATH || process.env.Path || '';
  const hasNodeDir = currentPath.toLowerCase().includes(NODE_DIR.toLowerCase());
  const nextPath = hasNodeDir ? currentPath : `${NODE_DIR};${currentPath}`;
  return {
    ...process.env,
    PATH: nextPath,
    Path: nextPath,
  };
}

function isPortListening(host, port, timeoutMs = 600) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

async function isDevServerRunning() {
  const [v4, v6] = await Promise.all([
    isPortListening('127.0.0.1', PORT),
    isPortListening('::1', PORT),
  ]);
  return v4 || v6;
}

function checkHttpReady(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 1000 }, (res) => {
      res.resume();
      resolve(res.statusCode !== undefined && res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowser(url) {
  if (SKIP_BROWSER) return;
  const child = spawn('cmd.exe', ['/d', '/c', 'start', '', url], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
}

async function waitForServerAndOpenBrowser(timeoutMs = 30000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await checkHttpReady(TARGET_URL)) {
      console.log(`[RefillMap] Ready at ${TARGET_URL}`);
      openBrowser(TARGET_URL);
      return true;
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  console.warn(`[RefillMap] Timed out waiting for ${TARGET_URL} readiness.`);
  return false;
}

async function main() {
  console.log(`[RefillMap] Checking ${TARGET_URL}...`);

  if (await isDevServerRunning()) {
    console.log('[RefillMap] Dev server is already running on port 5173 — skipping duplicate launch.');
    console.log(`[RefillMap] Ready at ${TARGET_URL}`);
    if (OPEN_IF_RUNNING) {
      openBrowser(TARGET_URL);
    }
    return;
  }

  console.log('[RefillMap] Starting Vite dev server via npm.cmd...');

  const env = buildChildEnv();

  if (NO_WAIT) {
    const detachedChild = spawn(
      'cmd.exe',
      ['/d', '/c', NPM_CMD, 'run', 'dev', '--', '--port', String(PORT), '--strictPort'],
      {
        cwd: PROJECT_ROOT,
        env,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }
    );
    detachedChild.unref();
    await waitForServerAndOpenBrowser();
    return;
  }

  const devProcess = spawn(
    'cmd.exe',
    ['/d', '/c', NPM_CMD, 'run', 'dev', '--', '--port', String(PORT), '--strictPort'],
    {
      cwd: PROJECT_ROOT,
      env,
      stdio: 'inherit',
      windowsHide: false,
    }
  );

  devProcess.on('error', (err) => {
    console.error('[RefillMap] Failed to start Vite dev server:', err.message);
    process.exit(1);
  });

  const forwardSignal = (signal) => {
    if (!devProcess.killed) {
      devProcess.kill(signal);
    }
  };
  process.on('SIGINT', () => forwardSignal('SIGINT'));
  process.on('SIGTERM', () => forwardSignal('SIGTERM'));

  waitForServerAndOpenBrowser().catch((err) => {
    console.error('[RefillMap] Browser launch check failed:', err.message);
  });

  devProcess.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('[RefillMap] Launcher error:', err);
  process.exit(1);
});
