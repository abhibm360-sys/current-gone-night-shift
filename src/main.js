// The booth loop: a street repairs itself to show how it is done, a touch starts the shift, ninety seconds later there is a result,
// three letters, and the town gets its light. Then the next player. Every phase ends by itself, whoever walks away.
import { Street, frame, tall } from './core/graph.js';
import { streetAt } from './core/rota.js';
import { Shift, SHIFT, WALK } from './core/shift.js';
import { Day, clean, TOWN } from './core/day.js';
import { skills } from './core/skills.js';
import { Depot, GOODS, prepare } from './core/depot.js';
import { Hold } from './core/hold.js';
import { Scene } from './view/scene.js';
import { Town } from './view/town.js';
import { Sound } from './view/audio.js';

const $ = (id) => document.getElementById(id);
const say = (id, text) => { const e = $(id); if (e.textContent !== String(text)) e.textContent = text; };
const params = new URLSearchParams(location.search); const isBoard = params.has('board');
const today = () => { const d = new Date(); return params.get('day') || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const storage = (() => { try { const s = window.localStorage; s.setItem('night-shift-test', '1'); s.removeItem('night-shift-test'); return s; } catch { return null; } })();
const wire = (() => { try { return new BroadcastChannel('night-shift'); } catch { return null; } })();
const seconds = () => performance.now() / 1000;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const homes = (n) => `${n} ${n === 1 ? 'home' : 'homes'}`;

const HOME = document.documentElement.hasAttribute('data-home'); // the edition for one player with a phone: a minute, no queue, a town that keeps its light
const LENGTH = HOME ? 60 : SHIFT;
const upright = () => innerHeight > innerWidth * 1.15;
const IDLE = HOME ? { work: 45, card: 1e9, booth: 60 } : { work: 14, card: 40, booth: 60 }; // seconds without a touch before the booth takes over again
const INTRO = { lit: 0.7, tangle: 0.75, go: 1.75 }; // the street as it was, the click, the wires fall together
const HOLD = 0.34; // of the walk: a moment to enjoy the finished street before it slides away
const CHOIR = 4; // finished streets keep humming along: this many of their sounds stay

const ART = { // one stroke drawing for everything the depot sells
  over: 'M12 3a9 9 0 1 0 .01 0M12 7.5V12l3.4 2.2', pay: 'M7 5h10M7 9.2h10M8 5c8 0 8 8.4 0 8.4H7L14.5 20', mate: 'M12 3.4a3.6 3.6 0 1 0 .01 0M5 20.5c0-9.6 14-9.6 14 0M8.4 5.4C9 2 15 2 15.6 5.4',
  tape: 'M12 3a9 9 0 1 0 .01 0M12 8.4a3.6 3.6 0 1 0 .01 0M12 21h9.5', fuse: 'M13.5 2.5 5.5 13.6h5.4L9.8 21.5l8.4-11.2h-5.6z', kin: 'M3 12.4 9 7l6 5.4M4.8 11v9h8.4v-9M12.6 8.6 15.8 5.8 21 10.6M19.4 9.4V20h-6',
};
const drawing = (d) => { const N = 'http://www.w3.org/2000/svg'; const s = document.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(N, 'path'); p.setAttribute('d', d); s.append(p); return s; };

class Booth {
  constructor() {
    this.scene = new Scene($('street')); this.town = new Town($('town'), TOWN, HOME ? 0.4 : 0); if (HOME) this.town.low = 0.39; this.sound = new Sound(); this.hold = new Hold();
    this.st = { dt: 0, beat: 0, time: 0, hover: null, drag: -1, near: -1, hint: -1, dead: false, rain: 0, flash: 0, stars: 1, shake: [], mute: new Set(), flies: 0.6, dawn: 0 };
    this.pops = []; this.past = $('past').getContext('2d'); frame(upright()); this.date = today(); this.day = new Day(storage, HOME ? 'home' : this.date); this.letters = ''; this.demo = 0; this.depot = HOME ? new Depot(storage) : null; if (HOME) this.goods(); this.told = 0; this.call = 0;
    this.keys(); this.sound.play(3); this.attract(); this.scene.resize(); this.last = seconds(); requestAnimationFrame(() => this.frame());
  }
  show(phase) { this.phase = phase; document.body.dataset.phase = phase; this.clock = 0; this.alive = seconds(); this.tell(); }

  // ---- phases
  attract() {
    this.newDay(); this.shift = null; this.finger = null; this.early = null; this.letters = ''; $('card').hidden = $('bye').hidden = true; $('say').classList.remove('show'); $('call').classList.remove('show'); this.pops = []; this.behind = []; Object.assign(this.st, { dead: false, dawn: 0, drag: -1, near: -1, hint: -1, stars: 1 });
    this.scene.room(tall ? 0.215 : 0.2, tall || HOME ? 0 : 0.265); this.show('attract'); this.wall(); if (HOME) say('pitch', this.day.homes ? `${this.townLine()}. Back on duty?` : 'The power is out. How many homes can you light in a minute?'); this.demoStreet(); this.clearPast();
  }
  /** The laptop may run through the night: the first player of the morning starts an empty list. */
  newDay() { if (today() === this.date) return; this.date = today(); if (HOME) return; this.day = new Day(storage, this.date); this.wall(); this.tell(); }
  /** The booth plays by itself, on streets that nobody will meet in a shift. */
  demoStreet() { this.newDay(); const level = streetAt(`${this.date} demo`, 2 + (this.demo++ % 5)); this.put(level); this.hand = { i: -1, t: -0.9, from: null, left: level.sol.map((_, i) => i) }; }
  put(level) { if (HOME && this.shift) level = prepare(level, this.depot.lv); this.st.help = HOME && this.shift ? 1 : 0; this.street = new Street(level); this.scene.setStreet(this.street, level.song); this.prev = { hits: new Map(this.street.hits.map((q) => [q.key, q])), lit: this.street.lit.slice() }; this.st.shake = []; this.st.drag = this.st.near = this.st.hint = -1; }
  begin() {
    this.newDay(); this.shift = new Shift(LENGTH + (this.depot?.seconds ?? 0)); $('depot').hidden = true; this.night = HOME ? `${this.date} ${this.day.players}` : this.date; $('card').hidden = $('bye').hidden = true; this.k = 0; this.behind = []; this.scene.room(tall ? 0.085 : 0.1, 0); this.put(streetAt(this.night, 0)); const { level } = this.street; this.at(level.sol, level.sol, 1); this.st.dead = false; this.beat = false; this.show('intro'); this.hud(); this.lights();
    say('say', 'Drag the boxes. When no wire touches another, the light comes back.');
  }
  /** Every box somewhere on its way from one place to another. */
  at(from, to, k) { from.forEach((p, i) => { const n = this.street.first + i; this.street.pos[n][0] = p[0] + (to[i][0] - p[0]) * k; this.street.pos[n][1] = p[1] + (to[i][1] - p[1]) * k - Math.sin(k * Math.PI) * 50; }); this.street.check(); }
  work() { this.show('work'); this.st.dead = false; this.prev = { hits: new Map(this.street.hits.map((q) => [q.key, q])), lit: this.street.lit.slice() }; this.shift.lit(this.street.lit.filter(Boolean).length); this.lights(); this.hud(); if (this.k < 2 && (!HOME || this.day.players < 2)) $('say').classList.add('show'); if (this.early) { const e = this.early; this.early = null; this.press(e); } }
  finishStreet() {
    if (!this.shift.finish()) return; if (HOME) this.extra(); this.st.drag = this.st.near = this.st.hint = -1; this.slid = false; this.sound.sfx('cheer'); $('say').classList.remove('show'); this.show('walk'); this.hud();
    this.street.wins.forEach((q) => { this.scene.burst(q.at[0], q.at[1], 12, '#ffd76a', 260); }); this.behind = [...this.behind, ...this.street.wins.map((q) => q.who)].slice(-CHOIR); this.next = streetAt(this.night, this.k + 1);
  }
  /** At home: what the neighbours and the spare fuse add to a finished street. */
  extra() {
    const { kin, fuse } = this.depot.lv; const { shift } = this; const [x, y] = this.street.pos[0]; if (kin) { shift.bank += kin; this.pops.push({ x, y: y - 40, t: -0.15, text: `+${kin}` }); }
    if (fuse) { shift.left = Math.min(shift.total, shift.left + fuse); const e = $('back'); e.textContent = `+${fuse} s`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
  }
  /** The finished street moves out on the left while the next one comes in from the right. */
  slide() {
    const { cv } = this.scene; const p = $('past'); if (p.width !== cv.width || p.height !== cv.height) { p.width = cv.width; p.height = cv.height; } this.past.drawImage(cv, 0, 0); p.style.visibility = 'visible'; this.k++; this.put(this.next); this.pops = []; this.lights(); this.slid = true;
  }
  clearPast() { $('past').style.visibility = 'hidden'; $('street').style.transform = ''; }
  over() {
    this.drop(); this.sound.sfx('cheer'); $('say').classList.remove('show'); this.shout('Morning!'); this.result = this.shift.result(); this.show('over'); this.hud(); this.clearPast();
  }
  card() {
    if (HOME) { this.home(); return; }
    const r = this.result; const place = this.day.placeOf(r); const best = this.day.above(r); $('call').classList.remove('show');
    const first = !this.day.players; say('kicker', !r.homes ? 'The wires won this time' : first ? 'First on duty today' : place === 1 ? 'The best shift of the day!' : `${nth(place)} best shift today`); say('total', r.homes); say('unit', r.homes === 1 ? 'home lit' : 'homes lit');
    if (HOME) { const top = this.day.board[0]; say('kicker', !r.homes ? 'The wires won this time' : first ? 'Your first shift' : place === 1 ? 'Your best shift so far!' : `Your ${nth(place)} best shift`); say('where', !top ? 'This is the number to beat.' : place === 1 ? `Before: ${homes(top.homes)}.` : `Your best: ${homes(top.homes)}.`); } else say('where', best ? `${best.name} is next: ${best.homes === r.homes ? 'the same homes, fewer moves' : `${homes(best.homes - r.homes)} more`}.` : first ? 'This is the number to beat.' : `${this.day.board[0].name} had ${homes(this.day.board[0].homes)}.`);
    $('skills').replaceChildren(...skills(r).map((q) => { const d = document.createElement('div'); const n = document.createElement('span'); n.textContent = q.name; const i = document.createElement('i'); i.style.setProperty('--v', `${q.score}%`); const b = document.createElement('b'); b.textContent = q.score; d.append(n, i, b); return d; }));
    say('tip', r.tip); this.letters = ''; this.slots(); $('card').hidden = false; this.show('card');
  }
  save() {
    if (this.phase !== 'card') return; $('card').hidden = true; const from = this.day.homes; const name = clean(this.letters); this.day.add(name, this.result); const n = this.result.homes; this.own = [from % TOWN, (from % TOWN) + n]; this.shown = false; this.full = n > 0 && this.day.homes % TOWN < n;
    this.show('bye'); this.town.look(...this.own); this.town.set(from % TOWN, 0, true); this.sound.sfx('cheer'); const b = $('bye'); b.firstElementChild.textContent = n ? `${name} lit ${homes(n)}` : 'Tomorrow, then'; b.lastElementChild.textContent = this.full ? 'The whole town has light! The next one is already waiting.' : this.townLine(); if (HOME) b.firstElementChild.textContent = n ? `+${homes(n)}` : 'Tomorrow, then'; b.hidden = false; this.behind = []; this.wall();
  }
  /** At home a shift ends in the town, and the depot is open. */
  home() {
    const r = this.result; const from = this.day.homes; const best = this.day.board[0]?.homes ?? 0; $('call').classList.remove('show'); this.day.add('YOU', r); const n = r.homes; const wage = this.depot.earn(n); this.own = [from % TOWN, (from % TOWN) + n]; this.shown = false; this.full = n > 0 && this.day.homes % TOWN < n; this.behind = [];
    this.show('bye'); this.town.look(...this.own); this.town.set(from % TOWN, 0, true); this.sound.sfx('cheer'); const b = $('bye'); b.firstElementChild.textContent = n ? `+${homes(n)}` : 'Tomorrow, then'; const shifts = `${this.depot.shifts} ${this.depot.shifts === 1 ? 'shift' : 'shifts'}`;
    b.lastElementChild.textContent = this.full ? `The whole town has light! It took you ${shifts}. The next town is waiting.` : `${this.townLine()}. ${!best ? '' : n > best ? 'Your best shift so far!' : `Your best shift: ${best}.`}`; b.hidden = false; $('depot').hidden = false; this.wage = wage; this.shelf();
  }
  /** The shelf of the depot: six things to buy. */
  goods() {
    $('goods').replaceChildren(...GOODS.map((g) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = g.id; b.append(...['b', 'span', 'i'].map((t) => document.createElement(t)), drawing(ART[g.id])); b.onclick = () => { this.alive = seconds(); if (this.depot.buy(g.id)) { this.sound.sfx('on', { k: this.depot.lv[g.id] + 2 }); this.shelf(); b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); } else this.sound.sfx('off'); }; return b; }));
  }
  shelf() {
    const { depot } = this; say('purse', depot.coins.toLocaleString('en')); say('wage', this.wage ? `+${this.wage.toLocaleString('en')} for this shift` : ''); for (const b of $('goods').children) { const g = GOODS.find((q) => q.id === b.dataset.id); const n = depot.lv[g.id]; const top = n >= g.max; const [name, text, price] = b.children; name.textContent = g.name; text.textContent = g.text(Math.min(n + 1, g.max)); price.textContent = top ? 'Done' : depot.price(g.id).toLocaleString('en'); b.classList.toggle('can', depot.can(g.id)); b.classList.toggle('top', top); b.style.setProperty('--n', n / g.max); b.setAttribute('aria-label', `${g.name}, step ${n} of ${g.max}. ${text.textContent}. ${top ? 'Complete' : `Costs ${price.textContent}`}`); }
  }
  townLine() { const { day } = this; if (!day.homes) return `The town is dark. ${TOWN.toLocaleString('en')} homes are waiting.`; const full = Math.floor(day.homes / TOWN); return `${(day.homes % TOWN).toLocaleString('en')} of ${TOWN.toLocaleString('en')} homes in the ${full ? `${nth(full + 1)} ` : ''}town have light`; }

  // ---- the hand
  pick(x, y, touch) { const { street, scene } = this; const reach = Math.max(touch ? 50 : 38, (touch ? 36 : 24) * scene.dpr / scene.s); let hit = -1; let d = reach; for (let n = street.first; n < street.pos.length; n++) { const e = Math.hypot(street.pos[n][0] - x, street.pos[n][1] - y); if (e < d) { d = e; hit = n; } } return hit; }
  press(e) {
    this.sound.unlock(); this.alive = seconds(); if (this.phase === 'attract') { this.begin(); return; } if (this.phase === 'walk') this.early = e; // quick hands may grab before the street stands still
    if (this.phase !== 'work' || this.st.drag >= 0) return; // one hand at a time
    const [x, y] = this.scene.toWorld(e.clientX, e.clientY); const n = this.pick(x, y, e.pointerType !== 'mouse'); if (n < 0) return; const { street, st } = this; st.drag = n; this.finger = e.pointerId; this.off = [street.pos[n][0] - x, street.pos[n][1] - y]; this.gone = 0; this.from = street.pos[n].slice(); this.shift.grab(); this.sound.sfx('grab'); st.hint = -1; try { $('street').setPointerCapture(e.pointerId); } catch { /* a made-up pointer in a test */ }
  }
  move(e) {
    if (this.early && this.early.pointerId === e.pointerId) this.early = e; if (this.st.drag >= 0 && this.phase === 'work' && e.pointerId !== this.finger) return;
    const [x, y] = this.scene.toWorld(e.clientX, e.clientY); const { st, street } = this; if (st.drag >= 0 && this.phase === 'work') {
      const p = street.pos[st.drag]; const [ox, oy] = p; street.move(st.drag, x + this.off[0], y + this.off[1]); const v = Math.hypot(p[0] - ox, p[1] - oy); this.gone += v; street.edges.forEach(([a, b], i) => { if (a === st.drag || b === st.drag) this.scene.kick(i, Math.min(v, 30) * 1.6); }); this.alive = seconds(); this.react(); st.hover = [p[0], p[1]];
    } else { st.near = this.phase === 'work' ? this.pick(x, y, e.pointerType !== 'mouse') : -1; st.hover = e.pointerType === 'mouse' && this.phase !== 'attract' ? [x, y] : null; $('street').style.cursor = this.phase === 'attract' ? 'pointer' : st.near >= 0 ? 'grab' : 'default'; }
  }
  /** A hand lets go. Without an event it is the clock that ends the shift. */
  drop(e) { const { st } = this; if (e && this.early?.pointerId === e.pointerId) this.early = null; if (st.drag < 0 || this.phase === 'attract' || (e && e.pointerId !== this.finger)) return; st.drag = -1; this.alive = seconds(); this.sound.sfx('drop'); this.shift.drop(this.gone); if (e && this.street.done) this.finishStreet(); }

  // ---- what changed on the street since the last look
  react() {
    const { street, scene, sound, prev, st } = this; const now = new Map(street.hits.map((q) => [q.key, q])); const demo = this.phase === 'attract'; let n = 0;
    for (const [k, q] of now) if (!prev.hits.has(k) && n++ < 2) { if (!demo) sound.sfx('spark'); scene.burst(q.at[0], q.at[1], 9, '#ffc36a'); scene.kick(k % 1000, 90); }
    n = 0; for (const [k] of prev.hits) if (!now.has(k) && n++ < 2) { const e = k % 1000; scene.kick(e, 130); if (!demo) { const [a, b] = street.edges[e]; const d = Math.hypot(street.pos[a][0] - street.pos[b][0], street.pos[a][1] - street.pos[b][1]); sound.sfx('twang', { k: Math.max(-3, Math.min(11, Math.round(10 - d / 52))) }); } }
    street.lit.forEach((v, i) => { if (v === prev.lit[i]) return; const q = street.wins[i]; if (v) { if (!demo) sound.sfx('on', { k: i }); scene.burst(q.at[0], q.at[1], 16, '#ffe28a', 190); if (!demo) this.pops.push({ x: q.at[0], y: q.at[1] - 26, t: 0 }); } else if (!demo) sound.sfx('off'); });
    this.prev = { hits: now, lit: street.lit.slice() }; if (this.shift) { this.shift.lit(street.lit.filter(Boolean).length); this.hud(); } if (st.dead) return; this.lights();
  }
  lights() { const { street, st } = this; const now = this.phase === 'attract' ? [] : st.dead ? [] : street.wins.filter((_, i) => street.lit[i]).map((q) => q.who); this.sound.lights(['attract', 'card', 'bye'].includes(this.phase) ? this.behind : [...this.behind, ...now]); }

  // ---- words on the screen
  shout(text) { const e = $('call'); e.textContent = text; e.classList.add('show'); this.call = seconds(); }
  hud() {
    const { shift } = this; if (!shift) return; const left = Math.ceil(shift.left - 0.001); const b = $('clock').firstElementChild; if (b.textContent !== String(left)) { b.textContent = left; if (left <= 10 && left > 0 && this.phase === 'work') this.sound.sfx('tap'); } $('clock').classList.toggle('late', left <= 10 && this.phase === 'work'); $('clock').lastElementChild.style.setProperty('--k', shift.left / shift.total);
    const h = $('homes').firstElementChild; if (h.textContent !== String(shift.homes)) { const up = shift.homes > +h.textContent; h.textContent = shift.homes; h.classList.remove('up'); if (up) { void h.offsetWidth; h.classList.add('up'); } } $('homes').lastElementChild.textContent = shift.homes === 1 ? 'home lit' : 'homes lit';
  }
  wall() {
    const { day } = this; const list = $('best'); const rows = day.board.slice(0, isBoard ? 10 : 6); list.replaceChildren(...(rows.length ? rows.map((e, i) => { const li = document.createElement('li'); const n = document.createElement('span'); n.textContent = i + 1; const b = document.createElement('b'); b.textContent = e.name; const v = document.createElement('i'); v.textContent = e.homes; const u = document.createElement('small'); u.textContent = e.homes === 1 ? 'home' : 'homes'; v.append(u); li.append(n, b, v); return li; }) : [Object.assign(document.createElement('li'), { className: 'none', textContent: 'Nobody yet. Be the first on duty.' })])); say('count', this.townLine());
  }
  keys() {
    const box = $('keys'); for (const k of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.onclick = () => this.letter(k); box.append(b); }
    const back = document.createElement('button'); back.type = 'button'; back.className = 'back'; back.textContent = 'Delete'; back.onclick = () => this.rub(); box.append(back); $('save').onclick = () => this.save();
  }
  letter(k) { if (this.phase !== 'card') return; this.alive = seconds(); if (this.letters.length < 3) this.letters += k; this.sound.sfx('tap'); this.slots(); }
  rub() { this.alive = seconds(); this.letters = this.letters.slice(0, -1); this.slots(); }
  slots() { [...$('slots').children].forEach((s, i) => { s.textContent = this.letters[i] || ''; s.classList.toggle('now', i === this.letters.length); }); }
  /** What the second screen needs to know. It reads the list of the day from the storage, or from here if there is none. */
  tell() { const s = this.shift; wire?.postMessage({ phase: this.phase, homes: s?.homes ?? 0, left: s?.left ?? 0, rows: this.phase === 'bye' || this.phase === 'attract' ? this.day.rows() : null, date: this.date }); }

  // ---- time
  frame() { const now = seconds(); const dt = Math.min(0.05, Math.max(0, now - this.last)); const real = Math.max(0, now - this.last); this.last = now; if (!window.__hold) this.step(dt, Math.min(real, 1)); requestAnimationFrame(() => this.frame()); }
  step(dt, real = dt) {
    const { st, sound, scene, shift } = this; const now = seconds(); st.dt = dt; st.time += dt; this.clock += dt; sound.tick(); st.beat = sound.beat(st.time); st.flash = Math.max(0, st.flash - dt * 3); if (this.phase === 'work') st.help = Math.max(0, (st.help || 0) - dt * 1.1); const idle = now - this.alive; const p = this.phase; const what = shift?.tick(real);
    if (p === 'attract') this.demoStep(dt);
    else if (p === 'intro') this.introStep();
    else if (p === 'work') { st.dawn = (1 - shift.left / shift.total) ** 2 * 0.75; st.stars = 1 - st.dawn; this.hud(); if (what === 'over') this.over(); else if (idle > IDLE.work) this.attract(); else { if (this.k < 2 && idle > 2.2 && st.drag < 0) st.hint = this.street.knot(); else if (idle > 7 && st.drag < 0) st.hint = this.street.knot(); if (this.k < 2 && this.gone > 60) $('say').classList.toggle('show', idle > 3); } } else if (p === 'walk') {
      const rest = WALK * (1 - HOLD); const k = Math.max(0, Math.min(1, (this.clock - WALK * HOLD) / rest)); if (k > 0 && !this.slid) this.slide(); if (this.slid) { const w = innerWidth; const x = ease(k) * w; $('past').style.transform = `translateX(${-x}px)`; $('street').style.transform = `translateX(${w - x}px)`; }
      if (what === 'next') { if (!this.slid) this.slide(); this.clearPast(); shift.arrive(this.street.nw); this.work(); }
    } else if (p === 'over') { st.dawn = Math.min(1, st.dawn + dt * 0.4); if (this.clock > 1.9) this.card(); } else if (p === 'card') { if (idle > IDLE.card) this.save(); } else if (p === 'bye') { const n = this.own[1] - this.own[0]; if (this.clock > 0.7 && !this.shown) { this.shown = true; this.town.set(this.own[0], n); } else if (this.shown && this.town.maybe && !this.town.pops.length) this.town.set(this.own[1]); if (this.clock > (HOME ? 60 : 5.5 + Math.min(2.5, (this.own[1] - this.own[0]) * 0.05))) this.attract(); }
    if (now - this.told > 0.1 && (this.phase === 'work' || this.phase === 'walk')) { this.told = now; this.tell(); }
    const gear = this.hold.tick(now); $('gear').style.setProperty('--progress', `${gear * 100}%`); if (gear === 1) { this.hold.release(); this.served = now; $('booth').showModal(); } else if ($('booth').open && now - this.served > IDLE.booth) $('booth').close(); // nobody stands behind settings that were left open
    if (this.phase === 'bye') this.town.draw(dt, { blocks: this.full && !HOME ? [{ name: this.day.rows().pop()[0], from: this.own[0], homes: this.own[1] - this.own[0] }] : HOME ? [] : this.day.blocks, own: this.own, party: this.full }); else { scene.draw(st); this.extras(dt); }
  }
  introStep() { // the street as it was a minute ago, then the click
    const { st } = this; const level = this.street.level; if (!st.dead && this.clock > INTRO.lit) { st.dead = true; st.flash = 0.35; this.sound.sfx('gone'); this.shout('Current gone!'); this.lights(); }
    if (st.dead) { const k = Math.min(1, Math.max(0, (this.clock - INTRO.lit - 0.2) / INTRO.tangle)); this.at(level.sol, level.start, ease(k)); if (k > 0 && k < 1) this.street.edges.forEach((_, i) => this.scene.kick(i, (Math.random() - 0.5) * 120)); }
    if (this.clock > INTRO.go) { $('call').classList.remove('show'); this.gone = 0; this.shift.begin(this.street.nw); this.work(); }
  }
  demoStep(dt) { // a hand takes one box after the other to its place
    const { hand: h, street, st } = this; h.t += dt; if (h.t < 0) return;
    if (h.i < 0) { if (!h.left.length || street.done) { if (h.t > 2.6) this.demoStreet(); return; } h.left.sort((a, b) => this.tangled(b) - this.tangled(a)); h.i = h.left.shift(); h.from = street.pos[street.first + h.i].slice(); h.t = 0; }
    const to = street.level.sol[h.i]; const n = street.first + h.i; const k = Math.min(1, h.t / 0.75); const e = ease(k); st.drag = n; street.move(n, h.from[0] + (to[0] - h.from[0]) * e, h.from[1] + (to[1] - h.from[1]) * e); st.hover = street.pos[n]; this.react(); if (k === 1) { h.i = -1; h.t = -0.32; st.drag = -1; if (street.done) { h.t = 0; st.hover = null; } }
  }
  tangled(i) { const n = this.street.first + i; return this.street.edges.reduce((s, [a, b], e) => s + (this.street.bad[e] && (a === n || b === n) ? 1 : 0), 0); }
  /** A plus one over every home that gets light, and the hand of the demo. */
  extras(dt) {
    const { c } = this.scene; this.scene.world(c); this.pops = this.pops.filter((q) => (q.t += dt) < 0.9); c.textAlign = 'center'; c.lineJoin = 'round'; for (const q of this.pops) { if (q.t < 0) continue; const k = q.t / 0.9; c.globalAlpha = 1 - k ** 3; c.font = `400 ${46 * Math.min(1, 0.5 + q.t * 5)}px Shrikhand, serif`; c.lineWidth = 9; c.strokeStyle = '#7d1f2c'; const w = q.text || '+1'; c.strokeText(w, q.x, q.y - k * 46); c.fillStyle = q.text ? '#8fe8c0' : '#ffd257'; c.fillText(w, q.x, q.y - k * 46); }
    if (this.phase === 'attract' && this.st.drag >= 0) { const [x, y] = this.street.pos[this.st.drag]; c.globalAlpha = 0.95; c.save(); c.translate(x + 6, y + 8); c.scale(1.7, 1.7); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 21); c.lineTo(5, 16.5); c.lineTo(8.6, 24.6); c.lineTo(12.4, 22.9); c.lineTo(8.9, 15); c.lineTo(15.4, 14.6); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = '#1a1030'; c.lineWidth = 2; c.fill(); c.stroke(); c.restore(); } c.globalAlpha = 1;
  }
}

/** The second screen: the whole town. Lights that the player on duty brings back flicker until the shift is over. */
class Board {
  constructor() {
    this.town = new Town($('town'), TOWN, 0.27); this.date = today(); this.day = new Day(storage, this.date); this.live = null; this.last = seconds(); this.town.resize(); this.wall(); this.town.set(this.day.homes % TOWN, 0, true);
    if (wire) wire.onmessage = ({ data }) => { if (data.rows) { this.date = data.date; this.day = new Day(null, data.date, data.rows); this.wall(); if (data.phase === 'bye') this.party = seconds() + (this.day.homes % TOWN < (this.day.blocks[0]?.homes ?? 0) ? 14 : 0); } this.live = ['work', 'walk', 'over', 'card'].includes(data.phase) ? { ...data, got: seconds() } : null; };
    requestAnimationFrame(() => this.frame());
  }
  frame() {
    const now = seconds(); const dt = Math.min(0.05, now - this.last); this.last = now; const l = this.live; if (l && now - l.got > 50) this.live = null; document.body.classList.toggle('busy', !!l && l.phase !== 'card'); const party = now < (this.party || 0); if (party) this.town.set(TOWN); else this.town.set(this.day.homes % TOWN, l ? l.homes : 0);
    if (l) { say('live-homes', homes(l.homes)); say('live-clock', `${Math.ceil(l.left)} s left`); } this.town.draw(dt, { blocks: party ? [] : this.day.blocks, party }); requestAnimationFrame(() => this.frame());
  }
}
Board.prototype.wall = Booth.prototype.wall; Board.prototype.townLine = Booth.prototype.townLine;

async function boot() {
  if (isBoard) document.body.classList.add('board');
  if (document.fonts) await Promise.race([Promise.all(['20px Shrikhand', '600 20px Mukta', '700 20px Mukta'].map((f) => document.fonts.load(f))), new Promise((r) => { setTimeout(r, 1500); })]).catch(() => {});
  const game = isBoard ? new Board() : new Booth();
  addEventListener('resize', () => { if (!isBoard && upright() !== tall) { frame(upright()); game.attract(); } game.scene?.resize(); game.town.resize(); }); // a phone that is turned gets the other street if (!isBoard) game.town.resize();
  if (HOME) { $('next').onclick = () => { if (game.phase === 'bye') game.begin(); }; const gear = $('gear'); gear.textContent = '♪'; gear.setAttribute('aria-label', 'Sound'); gear.setAttribute('aria-pressed', 'true'); gear.onclick = () => { game.sound.unlock(); game.sound.set({ on: !game.sound.on }); gear.setAttribute('aria-pressed', String(game.sound.on)); }; }
  if (!isBoard) {
    const cv = $('street'); cv.addEventListener('pointerdown', (e) => { e.preventDefault(); game.press(e); }); cv.addEventListener('pointermove', (e) => game.move(e)); cv.addEventListener('pointerup', (e) => game.drop(e)); cv.addEventListener('pointercancel', (e) => game.drop(e)); cv.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { if (game.phase !== 'card' || HOME) return; if (/^[a-z]$/i.test(e.key)) game.letter(e.key.toUpperCase()); else if (e.key === 'Backspace') game.rub(); else if (e.key === 'Enter' && document.activeElement !== $('save')) game.save(); });
    document.addEventListener('visibilitychange', () => game.sound.set({ hush: document.hidden }));
    const box = $('booth'); if (!HOME) { for (const what of ['pointerdown', 'change']) box.addEventListener(what, () => { game.served = seconds(); }); const gear = $('gear'); const off = () => game.hold.release(); gear.onpointerdown = (e) => { e.preventDefault(); game.hold.press(seconds()); }; gear.onpointerup = gear.onpointerleave = gear.onpointercancel = gear.onkeyup = gear.onblur = off; gear.oncontextmenu = (e) => e.preventDefault(); gear.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); game.hold.press(seconds()); } }; }
    $('close').onclick = () => box.close(); $('sound').onchange = (e) => { game.sound.unlock(); game.sound.set({ on: e.target.checked }); };
    $('open').onclick = () => { const u = new URL(location.href); u.searchParams.set('board', '1'); window.open(u, 'night-shift-town', 'popup,width=1280,height=720'); };
    $('full').onclick = () => { box.close(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };
    $('csv').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([game.day.csv()], { type: 'text/csv' })); a.download = `night-shift-${game.date}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    let sure = 0; $('wipe').onclick = (e) => { if (Date.now() - sure > 4000) { sure = Date.now(); e.target.textContent = 'Press again: every light goes out'; setTimeout(() => { e.target.textContent = 'Switch the town off and start again'; }, 4000); return; } sure = 0; game.day.clear(); game.attract(); box.close(); };
  }
  if (params.has('dev')) window.game = game;
  document.documentElement.dataset.ready = '1';
}
boot();
