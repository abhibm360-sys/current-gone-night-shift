// One player with a real mouse: waits, starts, repairs street after street, signs, and leaves. Usage: node tools/play.mjs [seconds per move] [board]
import { launch } from './browser.mjs';
import { mkdir } from 'node:fs/promises';
const pace = +(process.argv[2] || 0.45); const withBoard = process.argv.includes('board');
await mkdir('publish', { recursive: true }); const b = await launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const errors = [];
const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); await page.goto(`file://${process.cwd()}/dist/index.html?dev&day=2027-01-13`); await page.waitForSelector('html[data-ready]');
let board; if (withBoard) { board = await ctx.newPage(); await board.goto(`file://${process.cwd()}/dist/index.html?board=1&day=2027-01-13`); await page.bringToFront(); }
const shot = (n, p = page) => p.screenshot({ path: `publish/${n}.png` }); await page.waitForTimeout(2600); await shot('a-attract'); await page.mouse.click(600, 420); await page.waitForTimeout(1300); await shot('b-intro'); await page.waitForTimeout(700);
let n = 0; const t0 = Date.now();
for (;;) {
  const s = await page.evaluate(() => { const g = window.game; if (g.phase !== 'work') return { phase: g.phase }; const { street, scene } = g; const at = (p) => [(p[0] * scene.s + scene.ox) / scene.dpr, (p[1] * scene.s + scene.oy) / scene.dpr]; let best = null; street.level.sol.forEach((q, i) => { const p = street.pos[street.first + i]; const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > 14 && (!best || d > best.d)) best = { d, from: at(p), to: at(q) }; }); return { phase: g.phase, best, k: g.k }; });
  if (['card', 'bye', 'attract'].includes(s.phase)) break; if (s.phase !== 'work' || !s.best) { await page.waitForTimeout(60); continue; }
  await page.mouse.move(...s.best.from); await page.mouse.down(); await page.mouse.move(...s.best.to, { steps: 7 }); if (++n === 4 || n === 14 || n === 26) await shot(`c-work-${n}`); if (board && n === 20) await shot('g-board-live', board); await page.mouse.up(); await page.waitForTimeout(pace * 1000);
}
await page.waitForTimeout(700); await shot('d-card'); console.log('result', JSON.stringify(await page.evaluate(() => window.game.result)), 'moves by the mouse', n, 'seconds', ((Date.now() - t0) / 1000).toFixed(0));
await page.keyboard.type('ABI'); await shot('d-card-name'); await page.click('#save'); await page.waitForTimeout(3600); await shot('e-bye'); if (board) await shot('h-board', board); await page.waitForTimeout(6500); await shot('f-again'); console.log('phase', await page.evaluate(() => window.game.phase), 'errors', errors.length, errors.slice(0, 5)); await b.close(); process.exitCode = errors.length ? 1 : 0;
