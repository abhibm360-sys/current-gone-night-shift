// A long day at the booth in a few minutes: many players of different skill, some of whom walk away. Usage: node tools/soak.mjs [players]
import { execSync } from 'node:child_process';
import { launch } from './browser.mjs';
const N = +(process.argv[2] || 200); const STEP = +(process.argv[3] || 20); const b = await launch(['--enable-precise-memory-info', '--js-flags=--expose-gc']); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await p.addInitScript(() => { let v = 1000; performance.now = () => v; window.__later = (ms) => { v += ms; }; window.__hold = true; });
await p.goto(`file://${process.cwd()}/dist/index.html?dev&day=2027-01-13`); await p.waitForSelector('html[data-ready]');
const run = (from, n) => p.evaluate(async ([first, count]) => {
  const g = window.game; let s = 99 + first; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const real = [g.scene.draw, g.town.draw]; const quiet = () => {}; g.sound.sfx = g.sound.tick = quiet; let k = 0; // a day of sounds in ten minutes is more than the sound engine can play: they would pile up until the tab dies
  const out = { gone: 0, signed: 0, silent: 0, homes: [], long: 0, stuck: [] };
  const go = (sec) => { for (let t = 0; t < sec; t += 1 / 30) { window.__later(1000 / 30); k++; g.scene.draw = k % 150 ? quiet : real[0]; g.town.draw = k % 150 ? quiet : real[1]; g.step(1 / 30); } };
  const ev = (q) => ({ clientX: (q[0] * g.scene.s + g.scene.ox) / g.scene.dpr, clientY: (q[1] * g.scene.s + g.scene.oy) / g.scene.dpr, pointerType: 'mouse', pointerId: 1 });
  for (let i = 0; i < count; i++) {
    await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok, 30)); }); // let the browser breathe, as it does between two pictures
    const before = g.day.players; go(1 + r() * 6); if (g.phase !== 'attract') out.stuck.push(`${first + i} begins in ${g.phase}`); g.press({ clientX: 400, clientY: 400, pointerType: 'mouse', pointerId: 1 }); go(2); const skill = 0.5 + r() * 1.6; const leaves = r() < 0.12 ? 5 + r() * 70 : 1e9; let spent = 0; const t0 = performance.now();
    while (['work', 'walk'].includes(g.phase) && spent < leaves) {
      if (g.phase === 'walk') { go(0.1); continue; } const { street } = g; const far = street.level.sol.map((q, j) => [Math.hypot(street.pos[street.first + j][0] - q[0], street.pos[street.first + j][1] - q[1]), j]).filter((q) => q[0] > 14); const wild = r() < 0.4; const j = far.length ? far[Math.floor(r() * far.length)][1] : 0; const n = street.first + j; g.press(ev(street.pos[n])); const to = wild ? [100 + r() * 1080, 90 + r() * 330] : street.level.sol[j]; const d = 0.3 * skill; for (let q = 1; q <= 4; q++) { const at = street.pos[n]; g.move(ev([at[0] + ((to[0] - at[0]) * q) / 4, at[1] + ((to[1] - at[1]) * q) / 4])); go(d / 4); if (g.phase !== 'work') break; } g.drop({ pointerId: 1 }); go(0.6 * skill); spent += 0.9 * skill;
    }
    if (g.phase === 'work' || g.phase === 'walk') { out.gone++; go(20); if (g.phase !== 'attract' || g.day.players !== before) out.stuck.push(`${first + i} left and the booth is in ${g.phase}`); continue; }
    go(3); if (g.phase !== 'card') { out.stuck.push(`${first + i} has no card but ${g.phase}`); go(60); continue; } out.homes.push(g.result.homes); if (r() < 0.85) { for (const c of 'ABI') g.letter(c); go(3); g.save(); out.signed++; } else { out.silent++; go(41); } out.long = Math.max(out.long, (performance.now() - t0) / 1000); go(10); if (g.phase !== 'attract') out.stuck.push(`${first + i} ends in ${g.phase}`); if (g.day.players !== before + 1) out.stuck.push(`${first + i} was not counted`);
  }
  [g.scene.draw, g.town.draw] = real; window.gc?.(); return { ...out, players: g.day.players, all: g.day.homes, heap: Math.round(performance.memory.usedJSHeapSize / 1e5) / 10, day: performance.now() / 3.6e6 };
}, [from, n]);
const weight = () => Math.max(...execSync('ps -eo rss,args').toString().split('\n').filter((l) => l.includes('--type=renderer')).map((l) => parseInt(l, 10) / 1024));
let homes = []; for (let i = 0; i < N; i += STEP) { const r = await run(i, Math.min(STEP, N - i)); homes = homes.concat(r.homes); console.log(`${String(i + STEP).padStart(4)} players, ${r.players} on the list, ${r.all} homes, ${r.gone} walked off, ${r.silent} without a name, longest visit ${r.long.toFixed(0)} s, memory of the script ${r.heap} MB, of the whole page ${weight().toFixed(0)} MB, booth time ${r.day.toFixed(1)} h${r.stuck.length ? ` STUCK ${r.stuck.slice(0, 3).join('; ')}` : ''}`); }
homes.sort((a, z) => a - z); console.log('homes: least', homes[0], 'middle', homes[homes.length >> 1], 'most', homes[homes.length - 1], 'errors', errors.length, errors.slice(0, 3)); await b.close();
