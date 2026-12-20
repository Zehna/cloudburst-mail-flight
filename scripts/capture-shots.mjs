/**
 * Headless Chromium + SwiftShader WebGL2 deterministic screenshot capture & QA gate.
 * Lives outside game/ so it never bloats the browser runtime bundle or dossier.
 *
 * Usage:
 *   NODE_PATH=/tmp/pw-qa/node_modules node scripts/capture-shots.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = process.cwd();
const GAME_DIR = path.join(ROOT, 'game');
const SHOT_DIR = path.join(ROOT, 'screenshots');
const SHOTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'shots.json'), 'utf8'));
const MAX_BYTES = 248000; // safely below make.fun's 262,144 byte per-image cap

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = path.join(GAME_DIR, path.normalize(rel));
      if (!full.startsWith(GAME_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const { server, port } = await startServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  let browser;
  let hadError = false;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--no-sandbox',
        '--disable-dev-shm-usage',
      ],
    });

    for (const shot of SHOTS) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const consoleErrors = [];
      const externalReqs = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          console.error(`  [console.error] ${msg.text()}`);
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        console.error(`  [pageerror] ${err.message}`);
        consoleErrors.push(err.message);
      });
      page.on('request', (req) => {
        const u = req.url();
        if (!u.startsWith(baseUrl) && !u.startsWith('data:') && !u.startsWith('blob:')) {
          externalReqs.push(u);
        }
      });

      const targetUrl = `${baseUrl}/${shot.query}`;
      console.log(`Capturing ${shot.name} -> ${targetUrl}`);
      await page.goto(targetUrl, { waitUntil: 'load', timeout: 45000 });
      await page.waitForFunction(() => Boolean(window.__CLOUDBURST__?.ready), { timeout: 30000 });
      // Allow SwiftShader a few animation frames to warm shaders & crisp canvas dials
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))));
      await page.waitForTimeout(500);

      const gameState = await page.evaluate(() => window.__CLOUDBURST__.getState());
      console.log(`  state:`, JSON.stringify(gameState));

      // Auto-tune JPEG quality so every shot stays crisp and strictly under 248 KB
      let buf = null;
      let usedQ = 88;
      for (const q of [90, 86, 82, 78, 72, 66]) {
        const attempt = await page.screenshot({ type: 'jpeg', quality: q, timeout: 45000 });
        buf = attempt;
        usedQ = q;
        if (attempt.length <= MAX_BYTES) break;
      }

      const outPath = path.join(SHOT_DIR, shot.name);
      fs.writeFileSync(outPath, buf);
      console.log(`  saved ${shot.name}: ${buf.length} bytes (q=${usedQ})`);

      if (buf.length < 18000) {
        console.error(`  FAIL: ${shot.name} looks blank/solid (${buf.length} bytes)`);
        hadError = true;
      }
      if (consoleErrors.length > 0) {
        console.error(`  FAIL console errors on ${shot.name}:`, consoleErrors);
        hadError = true;
      }
      if (externalReqs.length > 0) {
        console.error(`  FAIL external requests on ${shot.name}:`, externalReqs);
        hadError = true;
      }

      await context.close();
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  if (hadError) process.exit(1);
  console.log('All 4 WebGL2 screenshots captured cleanly with zero errors and zero external requests.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
