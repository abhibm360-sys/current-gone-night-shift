// Every sound is made here, live. Each household is one part of the song; its window switches the part on.
import { SONGS } from './songs.js';

const ST = 2 ** (1 / 12);
// loudness of each part, set by measuring them one by one (tools/mix.mjs)
export const LEVEL = { radio: 0.81, sitar: 1.03, harmonium: 0.98, tabla: 1.38, fan: 1.45, pump: 1.19, cooker: 1.74, bell: 1.0, sewing: 3.36, game: 3.63, carrom: 3.0, mixie: 0.7, tumblers: 1.79, music: 1.6, dancer: 2.14, snore: 0.8, tv: 2.33, hum: 1.02 };
const PAN = { fan: 0, radio: 0.15, cooker: -0.35, harmonium: -0.2, tabla: 0.1, sitar: 0.3, bell: -0.4, sewing: 0.4, game: 0.35, pump: 0, carrom: -0.1, mixie: 0, tumblers: 0.5, music: -0.5, dancer: -0.3, snore: 0.2, tv: 0, hum: 0 };
const WET = { fan: 0.02, radio: 0.3, cooker: 0.25, harmonium: 0.22, tabla: 0.12, sitar: 0.3, bell: 0.5, sewing: 0.08, game: 0.15, pump: 0.02, carrom: 0.18, mixie: 0.12, tumblers: 0.35, music: 0.45, dancer: 0.25, snore: 0.1, tv: 0.4, hum: 0.5 };

export class Sound {
  constructor() {
    this.ctx = null; this.on = true; this.hush = false; this.song = SONGS[0]; this.step = 0; this.next = 0; this.t0 = 0; this.parts = {}; this.want = new Set(); this.cache = new Map(); this.rain = 0; this.seed = 7;
  }

  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try { this.attach(new C({ latencyHint: 'interactive' })); } catch { return; }
    }
    if (this.ctx.state === 'suspended' && !this.hush) this.ctx.resume().catch(() => {});
  }

  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }

  attach(ctx) {
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    const trim = this.gain(0.82, ctx.destination); comp.connect(lim); lim.connect(trim);
    this.master = this.gain(this.on && !this.hush ? 0.9 : 0, comp);
    this.music = this.gain(0.8, this.master);
    this.fx = this.gain(0.9, this.master);
    this.air = this.gain(0, this.master);
    // noise, and the echo of a street at night
    const n = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = this.rnd() * 2 - 1;
    const len = Math.floor(ctx.sampleRate * 1.7);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((this.rnd() * 2 - 1) - lp) * (0.55 - 0.42 * t); q[i] = lp * (1 - t) ** 3.2; } }
    this.echo = ctx.createConvolver();
    this.echo.buffer = ir;
    this.echo.connect(this.gain(0.9, this.master));
    this.crickets();
    this.next = ctx.currentTime + 0.1;
    this.t0 = this.next;
    this.step = 0;
    for (const id of this.want) this.part(id).g.gain.value = 1;
  }

  rnd() { this.seed = (Math.imul(this.seed, 1103515245) + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }

  set({ on, hush }) {
    if (on !== undefined) this.on = on;
    if (hush !== undefined) this.hush = hush;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.on && !this.hush ? 0.9 : 0, this.ctx.currentTime, 0.05);
    if (this.ctx.suspend) { if (this.hush && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); else if (!this.hush && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  }

  /** Night air: crickets, and rain when it rains. */
  crickets() {
    const { ctx } = this;
    for (const [f, rate, pan] of [[4300, 17, -0.6], [4850, 21, 0.5]]) {
      const o = ctx.createOscillator(); o.frequency.value = f;
      const am = ctx.createOscillator(); am.type = 'square'; am.frequency.value = rate;
      const slow = ctx.createOscillator(); slow.frequency.value = rate / 40;
      const g = this.gain(0); const g2 = this.gain(0);
      am.connect(this.gain(0.5, g.gain)); slow.connect(this.gain(0.6, g2.gain));
      const p = this.pan(pan); o.connect(g); g.connect(g2); g2.connect(p); p.connect(this.gain(0.02, this.air));
      o.start(); am.start(); slow.start();
    }
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900;
    const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 6500;
    this.rainG = this.gain(0, this.master);
    s.connect(f); f.connect(l); l.connect(this.rainG); s.start();
  }

  pan(v) { if (!this.ctx.createStereoPanner) return this.gain(1); const p = this.ctx.createStereoPanner(); p.pan.value = v; return p; }

  night({ air = 1, rain = 0 } = {}) { this.airV = air; this.rainV = rain; if (!this.ctx) return; const t = this.ctx.currentTime; this.air.gain.setTargetAtTime(air, t, 0.8); this.rainG.gain.setTargetAtTime(rain * 0.05, t, 0.8); }

  part(id) {
    if (this.parts[id]) return this.parts[id];
    const { ctx } = this;
    const g = this.gain(0);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000;
    const p = this.pan(PAN[id] ?? 0);
    const input = this.gain(LEVEL[id] ?? 1, lp);
    lp.connect(g); g.connect(p); p.connect(this.music);
    const wet = this.gain(WET[id] ?? 0.2, this.echo); g.connect(wet);
    return (this.parts[id] = { g, lp, input });
  }

  /** Which windows are lit decides which parts sound. */
  lights(ids) {
    const now = new Set(ids);
    if (this.ctx) {
      const t = this.ctx.currentTime;
      for (const id of now) if (!this.want.has(id)) { const p = this.part(id); p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(1, t, 0.09); p.lp.frequency.cancelScheduledValues(t); p.lp.frequency.setValueAtTime(400, t); p.lp.frequency.exponentialRampToValueAtTime(18000, t + 0.5); }
      for (const id of this.want) if (!now.has(id)) { const p = this.part(id); p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, 0.14); p.lp.frequency.cancelScheduledValues(t); p.lp.frequency.setTargetAtTime(160, t, 0.1); }
    }
    this.want = now;
  }

  play(song) { this.song = SONGS[song]; this.step = 0; if (this.ctx) { this.next = this.ctx.currentTime + 0.12; this.t0 = this.next; } }

  get dt() { return 60 / this.song.bpm / 4; }

  /** Position in the song in steps; the people in the windows move to it. */
  beat(fallback) { return this.ctx && this.ctx.state === 'running' ? Math.max(0, (this.ctx.currentTime - this.t0) / this.dt) : fallback / this.dt; }

  tick() {
    if (!this.ctx || this.hush) return;
    const now = this.ctx.currentTime;
    if (this.next < now - 0.3) { const skip = Math.ceil((now - this.next) / this.dt); this.step += skip; this.next += skip * this.dt; }
    while (this.next < now + 0.14) {
      for (const id of this.want) { const f = PARTS[id]; if (f) f(this, this.step % 128, this.next, this.part(id).input); }
      this.next += this.dt; this.step++;
    }
  }

  f(semi, oct = 0) { return this.song.root * ST ** semi * 2 ** oct; }
  chord(step) { return this.song.chords[Math.floor(step / 16) % 8]; }

  tone(to, t, f, dur, { type = 'sine', gain = 0.2, a = 0.006, f1 = 0, cut = 0, q = 0.7, sus = 0, vib = 0, rate = 5.2 } = {}) {
    const { ctx } = this;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) { const v = ctx.createOscillator(); v.frequency.value = rate; const vg = this.gain(0, o.frequency); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * vib, t + Math.min(0.35, dur * 0.6)); v.connect(vg); v.start(t); v.stop(t + dur + 0.1); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + a);
    if (sus) { g.gain.setValueAtTime(gain, t + Math.max(a, dur - sus)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02); } else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let e = o;
    if (cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; l.Q.value = q; o.connect(l); e = l; }
    e.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.06);
  }

  hiss(to, t, f, dur, { gain = 0.2, a = 0.003, type = 'bandpass', q = 1, f1 = 0, sus = 0 } = {}) {
    const { ctx } = this;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
    if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + a);
    if (sus) g.gain.setValueAtTime(gain, t + Math.max(a, dur - sus));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(to); s.start(t, (t * 7.31) % 1.2); s.stop(t + dur + 0.03);
  }

  /** A plucked string, worked out sample by sample and kept. */
  string(freq, bright) {
    const key = `${Math.round(freq * 10)}:${bright}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const sr = this.ctx.sampleRate; const n = Math.floor(sr * 1.7);
    const buf = this.ctx.createBuffer(1, n, sr); const d = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / freq)); const ring = new Float32Array(N); let lp = 0;
    for (let i = 0; i < N; i++) { lp += ((this.rnd() * 2 - 1) - lp) * bright; ring[i] = lp; }
    let k = 0; let peak = 0;
    for (let i = 0; i < n; i++) { const a = ring[k]; const b = ring[(k + 1) % N]; ring[k] = (a * 0.52 + b * 0.48) * 0.9968; const v = a + 0.18 * Math.max(-0.22, Math.min(0.22, a * 3)); d[i] = v; peak = Math.max(peak, Math.abs(v)); k = (k + 1) % N; }
    const fade = Math.floor(sr * 0.25); for (let i = 0; i < n; i++) { d[i] /= peak || 1; if (i > n - fade) d[i] *= (n - i) / fade; }
    this.cache.set(key, buf);
    return buf;
  }

  pluck(to, t, f, gain = 0.3, bright = 0.6, bend = 0) {
    const s = this.ctx.createBufferSource(); s.buffer = this.string(f, bright);
    if (bend) { s.playbackRate.setValueAtTime(ST ** -bend, t); s.playbackRate.exponentialRampToValueAtTime(1, t + 0.13); }
    const g = this.gain(gain, to); s.connect(g); s.start(t);
  }

  /** People: a few detuned voices through the shape of a mouth. */
  voice(to, t, f, dur, { gain = 0.1, vowel = 'a', f1 = 0, n = 3, a = 0.09, spread = 0.012 } = {}) {
    const { ctx } = this;
    const F = { a: [780, 1250, 2600], o: [430, 820, 2500], m: [260, 900, 2200], e: [480, 1850, 2600] }[vowel];
    const out = this.gain(0, to); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(gain, t + a); out.gain.setValueAtTime(gain, t + Math.max(a, dur - 0.2)); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const mix = this.gain(1);
    F.forEach((ff, i) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = [5, 7, 8][i]; const g = this.gain([1, 0.5, 0.16][i], out); mix.connect(b); b.connect(g); });
    if (vowel === 'm') { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 420; mix.connect(l); l.connect(this.gain(0.5, out)); }
    for (let i = 0; i < n; i++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; const k = f * (1 + (i - (n - 1) / 2) * spread);
      o.frequency.setValueAtTime(k, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1 * (k / f), t + dur);
      const v = ctx.createOscillator(); v.frequency.value = 4.6 + i * 0.5; v.connect(this.gain(k * 0.007, o.frequency)); v.start(t); v.stop(t + dur + 0.05);
      o.connect(mix); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  // ---- single sounds
  sfx(name, x = {}) {
    if (!this.ctx || this.hush || !this.on) return;
    const t = this.ctx.currentTime + 0.002; const to = this.fx;
    const S = this.song.scale;
    if (name === 'twang') { const k = x.k ?? 0; const s = S[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5); const g = this.gain(1, to); g.connect(this.gain(0.35, this.echo)); this.pluck(g, t, this.f(s, 0), 0.16 * (x.v ?? 1), 0.5); } else if (name === 'spark') { for (let i = 0; i < 4; i++) this.hiss(to, t + i * 0.021 * (1 + this.rnd()), 2600 + this.rnd() * 3800, 0.03, { gain: 0.09, q: 2 }); this.tone(to, t, 100, 0.07, { type: 'square', gain: 0.03, cut: 900 }); } else if (name === 'grab') { this.hiss(to, t, 1800, 0.03, { gain: 0.12 }); this.tone(to, t, 320, 0.05, { gain: 0.08, f1: 420 }); } else if (name === 'drop') { this.tone(to, t, 210, 0.09, { type: 'triangle', gain: 0.16, f1: 130 }); this.hiss(to, t, 900, 0.03, { gain: 0.1 }); } else if (name === 'on') { // a window comes alive: tube-light flicker, then a warm rise
      for (const at of [0, 0.07, 0.11]) this.hiss(to, t + at, 5200, 0.018, { gain: 0.1, q: 3 });
      this.tone(to, t + 0.02, this.f(0, -1), 0.4, { type: 'triangle', gain: 0.14, f1: this.f(0), a: 0.12 }); [0, 1, 2].forEach((i) => this.tone(to, t + 0.12 + i * 0.05, this.f(S[(x.k ?? 0) % 5] + i * 12), 0.5 - i * 0.1, { gain: 0.05 }));
    } else if (name === 'off') { this.tone(to, t, 420, 0.42, { type: 'triangle', gain: 0.13, f1: 55 }); this.hiss(to, t, 1200, 0.2, { gain: 0.05, f1: 200 }); } else if (name === 'gone') { // the whole street loses power
      this.tone(to, t, 150, 0.12, { type: 'square', gain: 0.16, f1: 50, cut: 700 }); this.hiss(to, t, 700, 0.09, { gain: 0.35 }); this.tone(to, t + 0.03, 300, 1.3, { type: 'sawtooth', gain: 0.09, f1: 30, cut: 900 });
      [[0.55, 330, 240], [0.63, 230, 170], [0.7, 420, 300], [0.6, 180, 135]].forEach(([at, a, b], i) => { const p = this.pan([-0.6, 0.5, 0.1, -0.2][i]); p.connect(to); p.connect(this.gain(0.4, this.echo)); this.voice(p, t + at, a, 0.95, { gain: 0.16, vowel: 'o', f1: b, n: 2 }); });
    } else if (name === 'cheer') { for (let i = 0; i < 9; i++) { const a = 190 + this.rnd() * 330; const p = this.pan(this.rnd() * 1.6 - 0.8); p.connect(to); p.connect(this.gain(0.4, this.echo)); this.voice(p, t + this.rnd() * 0.28, a, 0.9 + this.rnd() * 0.7, { gain: 0.09, vowel: this.rnd() < 0.5 ? 'a' : 'e', f1: a * (1.1 + this.rnd() * 0.35), n: 2, a: 0.05 }); } for (let i = 0; i < 26; i++) this.hiss(to, t + 0.25 + this.rnd() * 1.5, 1100 + this.rnd() * 1300, 0.035, { gain: 0.07 + this.rnd() * 0.08, q: 1.4 }); } else if (name === 'fuse') { this.hiss(to, t, 500, 0.12, { gain: 0.5 }); this.tone(to, t, 95, 0.3, { gain: 0.4, f1: 42 }); this.tone(to, t + 0.02, 1500, 0.05, { type: 'square', gain: 0.05 }); } else if (name === 'thunder') { this.hiss(to, t, 220, 2.6, { type: 'lowpass', gain: 0.5, f1: 60, a: 0.05, q: 0.4 }); this.hiss(to, t + 0.2, 140, 2.2, { type: 'lowpass', gain: 0.35, f1: 50, a: 0.3, q: 0.4 }); } else if (name === 'tap') { this.tone(to, t, 520, 0.07, { type: 'triangle', gain: 0.12, f1: 700 }); }
  }
}

const has = (list, s) => list.includes(s);
const tune = (snd, s) => snd.song.tune.find((n) => n[0] === s);

/** One function per household: (sound, step in the 8 bars, time, where to play). */
export const PARTS = {
  fan(a, s, t, to) { // blades as a soft bass
    const b = s % 16; const [r] = a.chord(s);
    if (has([0, 6, 8, 14], b)) a.tone(to, t, a.f(r, r > 4 ? -3 : -2), a.dt * (b % 8 === 0 ? 5 : 2), { type: 'triangle', gain: 0.5, a: 0.02, cut: 420 });
    if (b % 2 === 0) a.hiss(to, t, 260, a.dt * 1.7, { gain: b % 4 === 0 ? 0.1 : 0.06, a: 0.05, q: 0.8 });
  },
  radio(a, s, t, to) { // an old song through a small speaker
    const n = tune(a, s);
    if (s % 8 === 0) for (let i = 0; i < 3; i++) a.hiss(to, t + i * a.dt * 2.6 * a.rnd(), 3200, 0.012, { gain: 0.03, q: 3 });
    if (!n) return;
    const d = n[2] * a.dt * 0.96; const f = a.f(n[1], 0);
    a.tone(to, t, f, d, { type: 'triangle', gain: 0.24, a: 0.045, sus: 0.07, vib: 0.009 });
    a.tone(to, t, f * 2, d, { gain: 0.05, a: 0.06, sus: 0.07, vib: 0.009 });
    a.hiss(to, t, f * 2, d, { gain: 0.035, a: 0.05, q: 6, sus: 0.06 });
  },
  cooker(a, s, t, to) { // the weight rattles, and the whistle answers every fourth bar
    const b = s % 16;
    if (b % 2 === 0) a.hiss(to, t, 6800, 0.045, { gain: b % 4 === 2 ? 0.2 : 0.09, q: 1.6 });
    if (s === 60 || s === 124) { a.hiss(to, t, 2300, a.dt * 4.6, { gain: 0.26, a: 0.1, q: 7, f1: 3100, sus: 0.12 }); a.tone(to, t, a.f(7, 2), a.dt * 4.6, { gain: 0.07, a: 0.12, f1: a.f(12, 2), sus: 0.1 }); }
  },
  harmonium(a, s, t, to) { // reeds and bellows
    if (s % 16 !== 0) return; const [r, c] = a.chord(s); const d = a.dt * 15.6;
    c.forEach((n, i) => { const f = a.f(r + n + (r + n > 9 ? -12 : 0), 0); for (const [k, g] of [[0.997, 1], [1.004, 0.8]]) a.tone(to, t, f * k, d, { type: 'sawtooth', gain: 0.055 * g, a: 0.12, cut: 1500 - i * 150, sus: 0.16 }); });
  },
  tabla(a, s, t, to) {
    const p = 'D.nnd.nt' + 'D.n.g.nt' + 'D.nnd.nt' + 'g.nng.D.'; const k = (s % 128 >= 112 ? 'D.nnD.nngtgtDnDn' : p.slice(s % 32 < 16 ? 0 : 16, s % 32 < 16 ? 16 : 32))[s % 16];
    const na = (g) => { a.tone(to, t, a.f(0, 0), 0.24, { gain: 0.3 * g, a: 0.002 }); a.tone(to, t, a.f(0, 0) * 2.02, 0.13, { gain: 0.13 * g, a: 0.002 }); a.tone(to, t, a.f(0, 0) * 3.0, 0.07, { gain: 0.07 * g, a: 0.001 }); a.hiss(to, t, 2400, 0.018, { gain: 0.16 * g }); };
    const ge = (g) => { a.tone(to, t, 78, 0.34, { gain: 0.55 * g, a: 0.004, f1: 112 }); a.hiss(to, t, 300, 0.03, { gain: 0.14 * g }); };
    if (k === 'D') { na(1); ge(1); } else if (k === 'n') na(0.8); else if (k === 'g') ge(0.9); else if (k === 'd') { ge(0.6); na(0.45); } else if (k === 't') a.hiss(to, t, 950, 0.05, { gain: 0.24, q: 1.2 });
  },
  sitar(a, s, t, to) {
    const b = s % 16; const at = [0, 3, 6, 8, 11, 14].indexOf(b); if (at < 0) return; const [r, c] = a.chord(s); const o = [0, 1, 2, 3, 2, 1][at]; const n = o === 3 ? 12 : c[o];
    a.pluck(to, t, a.f(r + n + (r + n > 12 ? -12 : 0), 0), at === 0 ? 0.42 : 0.3, 0.75, at === 3 ? 2 : 0); if (b === 0) a.pluck(to, t, a.f(r, -1), 0.24, 0.5);
  },
  bell(a, s, t, to) { // a small brass bell
    if (s % 16 !== 0 && s % 32 !== 24) return; const [r] = a.chord(s); const f = a.f(r + (s % 32 === 24 ? 7 : 12) - (r > 6 ? 12 : 0), 1);
    [[1, 0.16, 2.2], [2.01, 0.07, 1.4], [2.76, 0.06, 0.9], [5.4, 0.03, 0.35]].forEach(([k, g, d]) => a.tone(to, t, f * k, d, { gain: g, a: 0.002 }));
  },
  sewing(a, s, t, to) { const b = s % 16; if (s % 64 >= 60) return; const v = [1, 0.35, 0.6, 0.35][b % 4]; a.hiss(to, t, 3600, 0.022, { gain: 0.26 * v, q: 2.4 }); a.tone(to, t, b % 4 === 0 ? 190 : 240, 0.03, { type: 'square', gain: 0.05 * v, cut: 1400 }); },
  game(a, s, t, to) { // a handheld, volume too high
    const b = s % 16; const [r, c] = a.chord(s); const pat = [0, -1, 2, -1, 1, -1, 2, 3, -1, 2, -1, 1, 0, -1, 1, -1][b]; if (pat < 0) return; const n = pat === 3 ? 12 : c[pat];
    a.tone(to, t, a.f(r + n + (r < -1 ? 12 : 0), 1), a.dt * 0.85, { type: 'square', gain: 0.07, a: 0.003, cut: 5200 });
  },
  pump(a, s, t, to) { if (s % 4 === 0) { a.tone(to, t, 128, 0.2, { gain: 0.75, f1: 44, a: 0.002 }); a.hiss(to, t, 1500, 0.014, { gain: 0.14 }); } else if (s % 4 === 2) a.hiss(to, t, 420, 0.09, { gain: 0.09, a: 0.02 }); },
  carrom(a, s, t, to) { const b = s % 16; if (b === 4 || b === 12) { a.hiss(to, t, 1900, 0.07, { gain: 0.42, q: 1.1 }); a.tone(to, t, 820, 0.05, { type: 'triangle', gain: 0.2, f1: 520 }); } if (b === 7 || (s % 32 === 26)) { a.tone(to, t, 1250, 0.03, { type: 'triangle', gain: 0.11 }); a.hiss(to, t, 3000, 0.02, { gain: 0.1 }); } },
  mixie(a, s, t, to) { // the grinder holds a tanpura's note
    if (s % 32 !== 0) return; const [r] = a.chord(s); const d = a.dt * 27; const f = a.f(r, -2);
    [[1, 0.13], [1.5, 0.07], [2.003, 0.09]].forEach(([k, g]) => a.tone(to, t, f * k, d, { type: 'sawtooth', gain: g, a: 0.5, cut: 900, q: 2, sus: 0.6, vib: 0.004, rate: 9 })); a.hiss(to, t, 1400, d, { gain: 0.02, a: 0.5, q: 0.6, sus: 0.6 });
  },
  tumblers(a, s, t, to) { // steel cups in the sink
    const b = s % 16; const i = [2, 5, 10, 13].indexOf(b); if (i < 0 || (s % 32 > 15 && i === 1)) return; const S = a.song.scale; const f = a.f(S[(i * 2 + Math.floor(s / 16)) % 5], 2);
    a.tone(to, t, f, 0.5, { gain: 0.13, a: 0.002 }); a.tone(to, t, f * 2.7, 0.2, { gain: 0.05, a: 0.001 }); a.hiss(to, t, 7000, 0.02, { gain: 0.06 });
  },
  music(a, s, t, to) { const b = s % 16; if (b % 2) return; const [r, c] = a.chord(s); const o = [2, 1, 0, 1, 2, 3, 2, 1][b / 2]; const f = a.f(r + (o === 3 ? 12 : c[o]) + (r < -1 ? 12 : 0), 1); a.tone(to, t, f, 0.75, { gain: 0.11, a: 0.002 }); a.tone(to, t, f * 4, 0.2, { gain: 0.03, a: 0.001 }); },
  dancer(a, s, t, to) { // ankle bells
    const v = [1, 0, 0, 0.5, 0.7, 0, 0.5, 0.5, 1, 0, 0.5, 0, 0.8, 0.5, 0.7, 0.5][s % 16]; if (!v) return; for (let i = 0; i < 4; i++) a.hiss(to, t + i * 0.011, 5200 + i * 900, 0.07, { gain: 0.1 * v, q: 9 }); if (v === 1) a.tone(to, t, 120, 0.09, { gain: 0.3, f1: 70 });
  },
  snore(a, s, t, to) { if (s % 32 === 0) { a.tone(to, t, a.f(0, -3), a.dt * 11, { type: 'sawtooth', gain: 0.3, a: 0.35, cut: 330, q: 3, sus: 0.4, vib: 0.05, rate: 23 }); a.hiss(to, t, 340, a.dt * 11, { gain: 0.12, a: 0.4, q: 2, f1: 520, sus: 0.3 }); } else if (s % 32 === 16) a.hiss(to, t, 900, a.dt * 9, { gain: 0.07, a: 0.2, q: 1.4, f1: 380 }); },
  tv(a, s, t, to) { // somebody has just said something terrible
    const hit = { 0: [0, 0.7], 56: [-1, 0.6], 60: [0, 1], 120: [1, 0.7], 122: [1, 0.7], 124: [0, 1.1] }[s]; if (!hit) return; const [r, c] = a.chord(s);
    for (const n of [...c, 12]) for (const k of [0.995, 1.005]) a.tone(to, t, a.f(r + n + hit[0], -1) * k, hit[1], { type: 'sawtooth', gain: 0.075, a: 0.012, cut: 2300 }); a.tone(to, t, 70, 0.3, { gain: 0.35, f1: 40 });
  },
  hum(a, s, t, to) { // the street sings without electricity
    const n = tune(a, s); if (!n) return; const d = n[2] * a.dt * 1.02;
    a.voice(to, t, a.f(n[1], -1), d + 0.12, { gain: 0.2, vowel: 'm', n: 3, a: 0.1 }); a.voice(to, t, a.f(n[1], 0), d + 0.12, { gain: 0.07, vowel: 'o', n: 3, a: 0.14, spread: 0.009 });
  },
};
