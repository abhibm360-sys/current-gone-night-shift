// How loud the song gets on the streets of one night, with the four homes that keep humming behind the player.
import { serve, launch } from './browser.mjs';
import { writeFileSync } from 'node:fs';
const { server, port } = await serve('.');
const b = await launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:${port}/tools/blank.html`);
const run = (ids, song, sec, keep) => p.evaluate(async ({ ids, song, sec, keep }) => {
  const { Sound } = await import('/src/view/audio.js');
  let vt = 0; const sr = 44100; const tape = new OfflineAudioContext(2, sr * sec, sr);
  Object.defineProperty(tape, 'currentTime', { get: () => vt });
  const s = new Sound(); s.attach(tape); s.play(song); s.next = 0.05; s.t0 = 0.05; s.lights(ids); s.night({ air: 0 });
  for (const i of ids) s.part(i).g.gain.setValueAtTime(1, 0);
  while (vt < sec - 0.2) { s.tick(); vt += 0.05; }
  const buf = await tape.startRendering(); const L = buf.getChannelData(0); const R = buf.getChannelData(1);
  // loudness with a rough ear curve: high-pass at 100 Hz, a lift above 2 kHz; mean over the loudest 60 % of 0.4 s blocks
  let hp = 0; let px = 0; let lp = 0; let peak = 0; const bl = []; let e = 0; const N = Math.floor(sr * 0.4); const a = Math.exp(-2 * Math.PI * 100 / sr); const c = 1 - Math.exp(-2 * Math.PI * 2000 / sr);
  for (let i = 0; i < L.length; i++) { const x = (L[i] + R[i]) / 2; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); hp = a * (hp + x - px); px = x; lp += (hp - lp) * c; const y = hp + 0.5 * (hp - lp); e += y * y; if (i % N === N - 1) { bl.push(e / N); e = 0; } }
  bl.sort((q, w) => w - q); const top = bl.slice(0, Math.ceil(bl.length * 0.6)); const l = 10 * Math.log10(top.reduce((q, w) => q + w, 0) / top.length + 1e-12);
  let out = null; if (keep) { const o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); out = btoa(t); }
  return { l, peak, out };
}, { ids, song, sec, keep });
const { streetAt } = await import('../src/core/rota.js'); const LEVELS = []; let behind = []; for (let k = 0; k < 14; k += 1) { const l = streetAt('2027-01-13', k); if (k % 3 === 1 || k > 10) LEVELS.push({ wins: [...new Set([...behind, ...l.wins.map((w) => w.who)])].map((who) => ({ who })), song: 3, k }); behind = [...behind, ...l.wins.map((w) => w.who)].slice(-4); }
for (const [i, l] of LEVELS.entries()) { const r = await run(l.wins.map((w) => w.who), l.song, 20, process.argv[2] === 'keep'); console.log('street', l.k + 1, 'parts', l.wins.length, r.l.toFixed(1), 'dB peak', r.peak.toFixed(2)); if (r.out) writeFileSync(`/tmp/street${i + 1}.pcm`, Buffer.from(r.out, 'base64')); }
await b.close(); server.close();
