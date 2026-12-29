// The film for the contest: a shift from the first touch to the name in the town, the second screen, and how Junie helped.
// node tools/film.mjs [fps] [w] [h] [out] [only these scenes]
// Time belongs to this script: the page gets a clock, timers, animations and an audio context that only move when a frame is taken. A made-up hand plays.
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch } from './browser.mjs';
const [, , FPS = '60', W = 1920, H = 1080, out = 'publish/film.mp4', ONLY = ''] = process.argv; const fps = +FPS; const D = '2027-01-13'; const LEN = 130; void H;
await mkdir('publish', { recursive: true }); const { server, port } = await serve('dist'); const b = await launch();
const want = (n) => !ONLY || ONLY.split(',').includes(n);
const silent = '/tmp/ns-silent.mp4'; const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
let frames = 0; const marks = []; const at = () => frames / fps; let sound = null;
const SLOW = 3.4; // off camera the hand takes its time, so that the shift ends where a good player ends
const NAMES = ['ZOE', 'KAI', 'MIA', 'RAJ', 'LEO', 'UMA', 'IVY', 'TOM', 'ANA', 'SAM', 'NIA', 'BEN', 'PIA', 'OZZ', 'EVA', 'JAY', 'LIN', 'MAX', 'NEO', 'RIA', 'TEA', 'VIC', 'WES', 'YAN'];
const rows = (n, seed = 3) => { let s = seed; const r = (k) => { s = (s * 16807) % 2147483647; return s % k; }; return Array.from({ length: n }, (_, i) => { const h = 9 + r(24); return [NAMES[i % NAMES.length], h, 2 + Math.floor(h / 5), Math.round(h * (0.8 + r(12) / 10))]; }); };

function clockwork(len) { // runs in the page before anything else
  let vt = 0; const frames = []; let timers = []; let id = 1; const born = new Map();
  performance.now = () => vt * 1000; window.requestAnimationFrame = (f) => frames.push(f);
  window.setTimeout = (f, ms = 0) => { timers.push([vt + ms / 1000, f, id]); return id++; }; window.clearTimeout = (k) => { timers = timers.filter((t) => t[2] !== k); };
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tape = new OfflineAudioContext(2, 48000 * len, 48000); Object.defineProperty(tape, 'currentTime', { get: () => window.__at }); Object.defineProperty(tape, 'state', { get: () => 'running' }); tape.resume = async () => {};
  window.AudioContext = function () { return tape; }; window.__at = 0; window.__tape = tape;
  window.__tick = (dt, quiet) => {
    vt += dt; if (!quiet) window.__at += dt; const due = timers.filter((t) => t[0] <= vt); timers = timers.filter((t) => t[0] > vt); due.forEach((t) => t[1]()); frames.splice(0).forEach((f) => f(vt * 1000)); if (quiet) return;
    for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, vt); a.pause(); } const end = a.effect.getComputedTiming().endTime; const t = (vt - born.get(a)) * 1000; if (t >= end) a.finish(); else a.currentTime = t; }
  };
}
/** The hand: looks, reaches, drags with a bend in the path, lets go. It only knows the mouse. */
function director() {
  const g = window.game; const cap = document.createElement('div'); cap.id = 'cap'; cap.append(document.createElement('span')); const cur = document.createElement('div'); cur.id = 'cur'; cur.innerHTML = '<svg viewBox="0 0 32 32" width="40" height="40"><path d="M5 3v21l5.2-4.9 3.9 8.6 4.2-1.9-3.8-8.3 7.2-.6z" fill="#fff" stroke="#1a1030" stroke-width="2.2" stroke-linejoin="round"/></svg>'; document.body.append(cap, cur);
  const h = { x: 1000, y: 640, on: false, plan: null, rest: 0.5, show: true, k: -1 }; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const cv = document.getElementById('street'); const fire = (type) => cv.dispatchEvent(new PointerEvent(type, { clientX: h.x, clientY: h.y, pointerType: 'mouse', pointerId: 1, bubbles: true, isPrimary: true }));
  const px = (p) => [(p[0] * g.scene.s + g.scene.ox) / g.scene.dpr, (p[1] * g.scene.s + g.scene.oy) / g.scene.dpr]; const smooth = (k) => k * k * k * (k * (6 * k - 15) + 10);
  const go = (to, sec, then) => { h.plan = { a: [h.x, h.y], b: to, t: 0, sec, bend: (r() - 0.5) * 0.22, then }; };
  window.film = {
    hand: h, pace: 1, go,
    say(t, [from, to, text, up = 3.4] = [9, 9, '']) { const k = Math.min(1, Math.max(0, (t - from) / 0.2)) * Math.min(1, Math.max(0, (to - t) / 0.2)); cap.firstChild.textContent = text; cap.style.bottom = `${up}%`; cap.style.opacity = k; cap.style.transform = `translateY(${(1 - k) * 14}px)`; },
    drive(dt, play) {
      const { plan } = h; if (plan) { plan.t += dt; const k = Math.min(1, plan.t / plan.sec); const e = smooth(k); const bend = Math.sin(k * Math.PI) * plan.bend; const [dx, dy] = [plan.b[0] - plan.a[0], plan.b[1] - plan.a[1]]; h.x = plan.a[0] + dx * e - dy * bend; h.y = plan.a[1] + dy * e + dx * bend; fire('pointermove'); if (k === 1) { h.plan = null; plan.then?.(); } } else if (h.rest > 0) h.rest -= dt; else if (play && g.phase === 'work' && h.k !== g.k) { h.k = g.k; h.rest = 0.55 * this.pace; } // a new street: first a look
      else if (play && g.phase === 'work') {
        const { street } = g; let best = null; street.level.sol.forEach((q, i) => { const p = street.pos[street.first + i]; const d = Math.hypot(p[0] - q[0], p[1] - q[1]); const v = g.tangled(i) * 100 + d * 0.1 - Math.hypot(px(p)[0] - h.x, px(p)[1] - h.y) * 0.05; if (d > 10 && (!best || v > best.v)) best = { v, p, q }; });
        if (best) { if (g.k > 1 && r() < 0.24) best.q = [best.q[0] + (r() - 0.5) * 190, best.q[1] + (r() - 0.2) * 110]; const reach = Math.hypot(px(best.p)[0] - h.x, px(best.p)[1] - h.y); go(px(best.p), (0.2 + reach / 1900) * this.pace, () => { fire('pointerdown'); h.on = true; const far = Math.hypot(px(best.q)[0] - h.x, px(best.q)[1] - h.y); go(px(best.q), (0.3 + far / 1500) * this.pace, () => { fire('pointerup'); h.on = false; h.rest = (0.08 + r() * 0.22) * this.pace; }); }); }
      }
      cur.style.transform = `translate(${h.x - 6}px,${h.y - 4}px) scale(${h.on ? 0.88 : 1})`; cur.style.opacity = h.show ? 1 : 0;
    },
    press() { fire('pointerdown'); fire('pointerup'); },
  };
}
const css = `#gear,#say{display:none!important}*{cursor:none!important}#cur{position:fixed;left:0;top:0;z-index:12;pointer-events:none;transform-origin:6px 4px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.5))}#cap{position:fixed;left:0;right:0;bottom:3.4%;text-align:center;pointer-events:none;z-index:11;opacity:0}#cap span{display:inline-block;font:400 34px/1.15 Shrikhand,serif;color:#ffd257;padding:12px 34px 14px;border-radius:99px;background:rgba(11,14,43,.86)}`;
async function open(query = '', players = 0, seed = 3) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: +W / 1280 }); await c.addInitScript(clockwork, LEN); await c.addInitScript(([d, r]) => { localStorage.setItem('night-shift/1', JSON.stringify({ date: d, rows: r })); }, [D, rows(players, seed)]);
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`http://127.0.0.1:${port}/index.html?dev=1&day=${D}${query}`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); await p.addStyleTag({ content: css }); if (!query.includes('board')) await p.evaluate(director); else await p.evaluate(() => { const cap = document.createElement('div'); cap.id = 'cap'; cap.append(document.createElement('span')); document.body.append(cap); window.film = { drive() {}, say(t, [from, to, text] = [9, 9, '']) { const k = Math.min(1, Math.max(0, (t - from) / 0.2)) * Math.min(1, Math.max(0, (to - t) / 0.2)); cap.firstChild.textContent = text; cap.style.opacity = k; } }; });
  return p;
}
async function film(p, name, sec, { caps = [], play = false, act = [], until, live } = {}) {
  marks.push([name, +at().toFixed(2)]); await p.evaluate((t) => { window.__at = t; }, at()); const n = Math.round(sec * fps);
  for (let f = 0; f < n; f++) {
    const t = f / fps; for (const [when, js] of act) if (Math.abs(t - when) < 0.5 / fps) await p.evaluate(js); const cap = caps.find((q) => t >= q[0] - 0.01 && t <= q[1]);
    const phase = await p.evaluate(({ dt, t, cap, play, live }) => { const g = window.game; if (live) g.live = { phase: 'work', homes: Math.floor(live[0] + t * live[1]), left: live[2] - t, got: performance.now() / 1000 }; window.film.drive(dt, play); window.film.say(t, cap); window.__tick(dt); return g.phase; }, { dt: 1 / fps, t, cap, play, live });
    const jpg = await p.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(jpg)) await new Promise((r) => { ff.stdin.once('drain', r); }); frames++; if (until && phase === until) break;
  }
}
/** The same hand goes on playing, only nobody watches: the film cuts to a later moment of the same shift. */
const skip = (p, left, pace) => p.evaluate(({ left, pace }) => { const g = window.game; const { sfx, lights } = g.sound; g.sound.sfx = () => {}; g.sound.lights = () => {}; window.film.pace = pace; let n = 0; while (n++ < 20000 && !(g.shift.left < left && g.phase === 'work')) { window.film.drive(1 / 60, true); window.__tick(1 / 60, true); } g.sound.sfx = sfx; g.sound.lights = lights; window.film.pace = 1.2; g.lights(); return [g.k, g.shift.homes, +g.shift.left.toFixed(1)]; }, { left, pace });
const pcm = async (p) => { const s = await p.evaluate(async () => { const buf = await window.__tape.startRendering(); const L = buf.getChannelData(0); const R = buf.getChannelData(1); const o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); const buf = Buffer.from(s, 'base64'); if (!sound) sound = new Int32Array(buf.length / 2); const a = new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2); for (let i = 0; i < a.length; i++) sound[i] += a[i]; await p.context().close(); };

// ---- 1. one shift
if (want('shift')) {
  const p = await open('', 14); await p.evaluate(() => { window.game.sound.unlock(); window.film.pace = 1.05; window.film.hand.rest = 0; window.film.go([900, 520], 2); });
  await film(p, 'wait', 4.4, { caps: [[0.4, 4.2, 'A booth game. While it waits, it shows how it is played.', 17]], act: [[3.0, () => { const g = window.game; const q = g.street.pos[g.street.first]; window.film.go([(q[0] * g.scene.s + g.scene.ox) / g.scene.dpr, (q[1] * g.scene.s + g.scene.oy) / g.scene.dpr], 1.3, () => window.film.press()); }]] });
  await film(p, 'first streets', 15.5, { play: true, caps: [[1.9, 5.4, 'Drag the boxes until no wires touch.'], [6.2, 10.2, 'Every home is a sound. Light them, and the band plays.'], [11, 14.8, 'One street done, the next one is waiting.']] });
  console.log('cut 1', await skip(p, 44, SLOW)); await film(p, 'middle', 11, { play: true, caps: [[0.3, 4.4, 'The streets grow from two homes to eight.'], [5.6, 10.4, 'The finished ones keep humming behind you.']] });
  console.log('cut 2', await skip(p, 9.5, SLOW)); await film(p, 'end', 14, { play: true, until: 'over', caps: [[0.3, 4.6, 'Ninety seconds. Then morning comes.']] });
  await p.evaluate(() => { window.film.go([905, 560], 1.4); }); await film(p, 'morning', 3, { until: 'card' });
  await film(p, 'card', 5.4, { caps: [[0.5, 5.2, 'Eye, plan, hand: measured from this shift, with one tip.']] });
  await film(p, 'name', 3, { act: [[0.4, () => window.game.letter('A')], [0.8, () => window.game.letter('B')], [1.2, () => window.game.letter('I')], [1.4, () => { const q = document.getElementById('save').getBoundingClientRect(); window.film.go([q.left + q.width * 0.62, q.top + q.height * 0.6], 0.8); }]], caps: [[0.2, 2.9, 'Three letters.']] });
  await p.evaluate(() => { window.film.hand.show = false; window.game.save(); }); await film(p, 'bye', 6, { caps: [[0.8, 5.8, 'They go up over the homes you lit.']] }); await pcm(p);
}
// ---- 2. the town
const board = async (name, sec, players, o) => { const p = await open('&board=1', players); await p.addStyleTag({ content: '#cap{right:28%!important}#cap span{font-size:27px;white-space:nowrap}' }); for (let i = 0; i < 240; i++) await p.evaluate(() => window.__tick(1 / 60, true)); await film(p, name, sec, o); await p.context().close(); };
const hum = async (sec, from) => { const p = await open('', 0); await p.evaluate(({ from, sec }) => { const g = window.game; window.__at = from; g.sound.unlock(); g.sound.play(3); const band = ['fan', 'tabla', 'radio', 'sitar', 'harmonium', 'bell']; let n = 0; for (let t = 0; t < sec; t += 1 / 60) { const k = Math.min(band.length, 1 + Math.floor(t / 1.6)); if (k !== n) { n = k; g.sound.lights(band.slice(0, n)); } g.sound.tick(); window.__at += 1 / 60; } g.sound.lights([]); }, { from, sec }); await pcm(p); };
if (want('town')) {
  const t0 = at(); await board('town, few', 5, 9, { live: [4, 2.2, 61], caps: [[0.3, 4.8, 'The second screen: one town, a thousand homes.']] });
  await board('town, many', 5, 32, { live: [11, 2.4, 38], caps: [[0.2, 4.8, 'Everybody at the booth lights it together.']] });
  await board('town, full', 5.5, 44, { act: [[0.6, () => { const g = window.game; g.party = performance.now() / 1000 + 14; }]], caps: [[0.4, 5.2, 'Whoever lights the last home gets the fireworks.']] }); await hum(at() - t0, t0);
}
// ---- 3. how it was made: pages of our own, in the look of the game
const sheet = async (name, sec, title, list) => { const p = await open('', 0); await p.evaluate(({ title, list }) => { const g = window.game; window.film.hand.show = false; for (const id of ['title', 'start', 'wall']) document.getElementById(id).style.display = 'none'; const d = document.createElement('section'); d.id = 'sheet'; const h = document.createElement('h2'); h.textContent = title; d.append(h); for (const [a, b, when] of list) { const r = document.createElement('div'); r.dataset.at = when; const x = document.createElement('b'); x.textContent = a; const y = document.createElement('span'); y.textContent = b; r.append(x, y); d.append(r); } document.body.append(d); const { say } = window.film; window.film.say = (t, c) => { say(t, c); d.querySelectorAll('div').forEach((r) => { const k = Math.min(1, Math.max(0, (t - r.dataset.at) / 0.35)); r.style.opacity = k; r.style.transform = `translateY(${(1 - k) * 18}px)`; }); }; g.sound.unlock(); g.sound.play(3); g.lights = () => g.sound.lights(['fan', 'tabla', 'radio', 'sitar', 'harmonium']); g.lights(); }, { title, list }); await p.addStyleTag({ content: '#sheet{position:fixed;left:6%;right:6%;top:9%;padding:34px 46px 30px;border-radius:26px;background:rgba(11,14,43,.95);font:600 25px/1.34 Mukta,sans-serif;color:#fff3da;z-index:10}#sheet h2{font:400 44px/1.15 Shrikhand,serif;color:#ffd257;margin:0 0 16px}#sheet div{display:grid;grid-template-columns:230px 1fr;gap:26px;padding:12px 0 9px;border-top:1px solid rgba(255,243,218,.18);opacity:0}#sheet b{color:#9fe8ff;font-weight:700}' }); await film(p, name, sec); await p.evaluate(() => window.game.sound.lights([])); await pcm(p); };
if (want('junie')) {
  await sheet('junie', 17, 'What Junie, the JetBrains agent, did', [['The rules first', '.junie/guidelines.md: the core never reads a clock, every change has a test, a test is never made weaker to get it green.', 0.4], ['The shift', 'Clock, score, moves, tips. Green tests, and three real mistakes that we found by reading the tests first.', 3.6], ['The day', 'One row per player, everything else is computed. List and town can never disagree.', 7.2], ['The skills', 'Eye, plan and hand, from the numbers of the shift.', 10.6], ['The review', 'Junie read the booth page, which it had not written, and asked what goes wrong at a fair.', 13]]);
  await sheet('found', 9.5, 'What the review found', [['The bug', 'The laptop runs through the night. The first player of the morning would have been entered into yesterday’s list.', 0.4], ['The test', 'The clock goes from 23:59 to nine in the morning. It failed before the repair and passes now.', 3.6], ['The log', 'Every task, every mistake, ours included: docs/how-it-was-made.md', 6.6]]);
}
// ---- 4. the name
if (want('end')) { const p = await open('', 0); await p.evaluate(() => { window.film.hand.show = false; const line = document.querySelector('#title p'); line.textContent = 'One file, one laptop, no network. Open source.'; line.style.fontSize = '32px'; for (const id of ['start', 'wall']) document.getElementById(id).style.display = 'none'; const g = window.game; g.sound.unlock(); g.sound.play(3); g.lights = () => g.sound.lights(['fan', 'tabla', 'radio', 'sitar', 'harmonium']); g.lights(); for (let i = 0; i < 2000 && !g.street.done; i++) window.__tick(1 / 60, true); g.sound.sfx('cheer'); }); await film(p, 'title', 4.4); await pcm(p); }
ff.stdin.end(); await new Promise((r) => { ff.on('close', r); }); await b.close(); server.close();
const stop = at(); sound ??= new Int32Array(48000 * 2 * LEN); const o = new Int16Array(sound.length); for (let i = 0; i < o.length; i++) o[i] = Math.max(-32768, Math.min(32767, sound[i])); await writeFile('/tmp/ns.pcm', Buffer.from(o.buffer));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', '/tmp/ns.pcm', '-af', `afade=t=out:st=${(stop - 0.8).toFixed(2)}:d=0.8,loudnorm=I=-15:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false`, '-ar', '48000', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String(stop), '-movflags', '+faststart', out]);
console.log(`${frames} frames, ${stop.toFixed(2)} s -> ${out}`, JSON.stringify(marks));
