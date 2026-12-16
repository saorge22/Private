// Dessin du plateau : unités, combats, effets des capacités.
import { UNITS, MOBS, COMPONENTS, COMBOS, TRAITS, isComponent, monstersFor, unitImg, cardImg, traitImg } from '/shared/data.js';
import { SPRITES } from '/shared/sprites.js';
import { Sim, mirror } from '/shared/sim.js';
import { W, H, cell, BENCH, BENCH_TOP, ITEMS, CHESTS, CHESTS_TOP, hexPath } from './geo.js';
import { play } from './audio.js';

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const TAU = Math.PI * 2;
export const COL = { poison: '#9be53a', arcane: '#6fc3ff', fire: '#ff8b3a', ice: '#a8ecff', shadow: '#a066ff', mud: '#8d7a3c', web: '#eaf7dc',
  void: '#9a4dff', time: '#ffd36b', crystal: '#eaa8ff', leaf: '#8fe07a', bone: '#e8e0c4', sun: '#ffd45a', blood: '#ff4a62', soul: '#b79bff', sand: '#ffcf7a', bolt: '#bfe2ff', dart: '#9be53a', flask: '#9be53a', venom: '#9be53a' };
const img = {}, white = {};
const spriteOf = (id) => SPRITES[id] || (UNITS[id] || MOBS[id]).art;
const ready = (i) => i && (i.naturalWidth || i.raster);
// 4 essais : une image ratée au démarrage laisserait une case vide dans la boutique
const load = async (src) => {
  let i;
  for (let n = 0; n < 4; n++) {
    if (n) await new Promise((ok) => setTimeout(ok, 500 * n));
    i = new Image();
    if (await new Promise((ok) => { i.onload = () => ok(true); i.onerror = () => ok(false); i.src = src; })) break;
  }
  return i;
};
/** Les SVG sont convertis une fois pour toutes : les redessiner à chaque image serait lent */
function raster(i, w, h) {
  if (!i.naturalWidth) return i;
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); c.raster = true; return c;
}
export async function loadImages(progress) {
  const jobs = [...Object.keys(UNITS).map((id) => ['u:' + id, unitImg(id)]), ...Object.keys(COMPONENTS).map((id) => ['i:' + id, `/img/items/${id}.svg`]),
    ...Object.keys(MOBS).map((id) => ['u:' + id, `/img/monstres/${id}.svg`]), ['coffre', '/img/coffre.svg'], ['map', '/img/map.jpg'],
    // utilisées par la boutique et les fiches : chargées avant la partie pour ne jamais s'afficher vides
    ...Object.keys(UNITS).map((id) => ['c:' + id, cardImg(id)]), ...Object.keys(UNITS).filter((id) => UNITS[id].color).map((id) => ['s:' + id, cardImg(id, 'shop')]), ...Object.keys(TRAITS).map((id) => ['t:' + id, traitImg(id)])];
  let n = 0;
  await Promise.all(jobs.map(async ([k, src]) => { img[k] = await load(src); progress(++n / jobs.length); }));
  for (const id of [...Object.keys(MOBS), ...Object.keys(UNITS).filter((k) => UNITS[k].color)]) img['u:' + id] = raster(img['u:' + id], 420, 420);
  img.coffre = raster(img.coffre, 240, 200);
  for (const id of [...Object.keys(UNITS), ...Object.keys(MOBS)]) { // silhouette blanche pour l'éclat d'impact
    const c = document.createElement('canvas'), S = spriteOf(id); c.width = S.w; c.height = S.h;
    const x = c.getContext('2d'); if (ready(img['u:' + id])) x.drawImage(img['u:' + id], 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, S.w, S.h); white[id] = c;
  }
}
let scale = 1;
export function resize(s) {
  const d = Math.min(2, window.devicePixelRatio || 1);
  scale = Math.min(2, s * d); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
}

// Images dont le personnage est tourné vers la gauche
const FACING = { reine: -1, gardien: -1, empereur: -1, magus: -1 };
const unitHeight = (id, star, s, def) => {
  const d = def || UNITS[id] || MOBS[id], S = spriteOf(d.sprite || id);
  return Math.min(d.size * 1.04, ((d.wide || 100) * S.bh) / S.bw) * s * [1, 1.09, 1.2][star - 1]; // jamais plus large que sa case
};

/** Dessine une unité ; renvoie la hauteur du sommet du corps */
function drawUnit(o) {
  const def = o.def || UNITS[o.id] || MOBS[o.id], sid = def.sprite || o.id, S = spriteOf(sid), im = img['u:' + sid];
  const h = unitHeight(o.id, o.star, o.s, def), k = h / S.bh, al = o.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha = al * 0.34; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(o.x, o.y + 3, Math.min(def.wide ? 80 : 44, S.bw * k * 0.42), 11 * o.s, 0, 0, TAU); ctx.fill();
  if (o.star > 1 && !o.plain) {
    ctx.globalAlpha = al * 0.85; ctx.lineWidth = 2.5 * o.s; ctx.strokeStyle = o.star === 3 ? '#ffd84d' : '#dfe9f2';
    ctx.beginPath(); ctx.ellipse(o.x, o.y + 3, 33 * o.s, 12 * o.s, 0, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = al;
  const face = UNITS[sid]?.color ? 1 : (o.face || 1) * (FACING[sid] || 1), /* un chiffre ne se retourne pas */ br = Math.sin((o.t || 0) * 2.6 + (o.seed || 0) * 1.7) * 0.014;
  ctx.translate(o.x + (o.ox || 0), o.y + 6 * o.s + (o.oy || 0));
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale(face * (1 - br) * (o.sx || 1), (1 + br) * (o.sy || 1));
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 22 * scale; }
  if (ready(im)) ctx.drawImage(im, -S.ax * k, -S.ay * k, S.w * k, S.h * k);
  ctx.shadowBlur = 0;
  if (o.flash > 0) { ctx.globalAlpha = al * o.flash; ctx.drawImage(white[sid], -S.ax * k, -S.ay * k, S.w * k, S.h * k); }
  ctx.restore();
  return h;
}

export function drawItem(id, x, y, r) {
  const done = !isComponent(id);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35);
  ctx.fillStyle = done ? '#3a2c12' : '#1b2430'; ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.12); ctx.strokeStyle = done ? '#ffcf5a' : '#8fa3b5'; ctx.stroke();
  const put = (c, cx, cy, q) => img['i:' + c].naturalWidth && ctx.drawImage(img['i:' + c], cx - q, cy - q, q * 2, q * 2);
  const em = COMBOS[id]?.trait && img['t:' + COMBOS[id].trait];
  if (em) { if (em.naturalWidth) ctx.drawImage(em, x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56); }
  else if (done) { const [a, b] = COMBOS[id].from; put(a, x - r * 0.3, y - r * 0.3, r * 0.6); put(b, x + r * 0.32, y + r * 0.32, r * 0.6); } else put(id, x, y, r * 0.78);
  ctx.restore();
}
function drawStar(x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fillStyle = col; ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 2; ctx.stroke(); ctx.fill();
}
function drawStars(star, x, y, s) {
  const r = 6.5 * s, col = ['#c98f5a', '#e6eef6', '#ffd84d'][star - 1];
  for (let i = 0; i < star; i++) drawStar(x + (i - (star - 1) / 2) * r * 2.1, y, r, col);
}
function drawBar(u, x, y, s, ally, mine) {
  const w = 64 * s, h = 7.5 * s, X = x - w / 2;
  ctx.fillStyle = 'rgba(10,12,16,.85)'; ctx.fillRect(X - 1.5, y - 1.5, w + 3, h + (u.maxMana ? 4.5 * s : 0) + 3);
  const sh = u.shield || 0, tot = Math.max(u.maxHp, u.hp + sh);
  ctx.fillStyle = ally ? (mine ? '#58d162' : '#4fb3e8') : '#e8524a'; ctx.fillRect(X, y, (w * Math.max(0, u.hp)) / tot, h);
  if (sh) { ctx.fillStyle = '#f2f4f7'; ctx.fillRect(X + (w * u.hp) / tot, y, (w * sh) / tot, h); }
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  for (let q = 300; q < tot; q += 300) ctx.fillRect(X + (w * q) / tot, y, 1, h * 0.6);
  if (u.maxMana) { ctx.fillStyle = '#4aa0ff'; ctx.fillRect(X, y + h + 1, (w * Math.min(u.mana, u.maxMana)) / u.maxMana, 3.5 * s); }
}
function glow(x, y, r, col, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, 'transparent');
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function bolt(x0, y0, x1, y1, col, w) {
  ctx.beginPath(); ctx.moveTo(x0, y0);
  const n = 7;
  for (let i = 1; i < n; i++) ctx.lineTo(x0 + ((x1 - x0) * i) / n + (Math.random() - 0.5) * 22, y0 + ((y1 - y0) * i) / n + (Math.random() - 0.5) * 22);
  ctx.lineTo(x1, y1); ctx.strokeStyle = col; ctx.lineWidth = w * 3; ctx.globalAlpha *= 0.35; ctx.stroke(); ctx.globalAlpha /= 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = w; ctx.stroke();
}

const castColor = (u) => (u.def.traits[0] ? TRAITS[u.def.traits[0]].color : '#ff9a5a');

// ── Combat rejoué ──
export class Fight {
  constructor(f, elapsedMs, viewer) {
    this.f = f; this.flip = f.b === viewer && f.a !== viewer;
    this.sim = new Sim({ seed: f.seed, a: f.ua, b: f.ub });
    this.start = performance.now() - elapsedMs; this.fx = []; this.nums = []; this.parts = []; this.vis = new Map(); this.done = 0;
  }
  side(u) { return this.flip ? 1 - u.side : u.side; } // 0 = en bas de l'écran
  at(p) { return this.flip ? mirror(p) : p; }
  pos(u) {
    const a = this.at(u), p = cell(a.r, a.c);
    if (!u.move || this.sim.over) return p;
    const b = this.at(u.move), q = cell(b.r, b.c), k = Math.min(1, Math.max(0, (this.now - u.move.t0) / (u.move.t1 - u.move.t0)));
    return { x: q.x + (p.x - q.x) * k, y: q.y + (p.y - q.y) * k, s: q.s + (p.s - q.s) * k, hop: Math.sin(k * Math.PI) };
  }
  v(u) { let v = this.vis.get(u.key); if (!v) this.vis.set(u.key, (v = { flash: 0, atk: -9, cast: -9, die: 0, hp: u.hp, mana: u.mana })); return v; }
  unit(key) { return this.sim.units.find((u) => u.key === key); }
  mid(u) { const p = this.pos(u); return { x: p.x, y: p.y - unitHeight(u.id, u.star, p.s, u.def) * 0.45, s: p.s }; }
  addFx(dur, draw, under) { this.fx.push({ t0: this.now, dur, draw, under }); }
  spark(x, y, col, n, sp = 90, size = 3) {
    if (this.parts.length > 350) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 30, life: 0.35 + Math.random() * 0.4, age: 0, col, size: size * (0.5 + Math.random()) }); }
  }

  update(dt) {
    this.now = (performance.now() - this.start) / 1000;
    const sim = this.sim; let n = 0;
    while (!sim.over && sim.t < this.now) {
      const late = this.now - sim.t > 0.6;
      sim.step();
      if (!late) for (const e of sim.events) this.event(e);
      sim.events.length = 0;
      if (++n > 1200) break;
    }
    if (sim.over && !this.done) this.done = this.now;
    for (const p of this.parts) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; }
    this.parts = this.parts.filter((p) => p.age < p.life);
    this.fx = this.fx.filter((f) => this.now - f.t0 < f.dur);
    this.nums = this.nums.filter((f) => this.now - f.t0 < f.dur);
  }

  event(e) {
    const u = e.key !== undefined ? this.unit(e.key) : null;
    if (e.type === 'dmg') {
      const v = this.v(u), m = this.mid(u);
      if (e.kind !== 'poison' && e.kind !== 'burn') { v.flash = 1; play('hit'); this.spark(m.x, m.y, e.kind === 'phys' ? '#ffd9a0' : '#c9a6ff', 3); }
      const near = this.nums.find((q) => q.key === u.key && q.kind === e.kind && this.now - q.t0 < 0.28);
      if (near) { near.n += e.n; near.crit ||= e.crit; } else this.nums.push({ key: u.key, kind: e.kind, n: e.n, crit: e.crit, x: m.x + (Math.random() - 0.5) * 34, y: m.y - 12, t0: this.now, dur: 0.85 });
    } else if (e.type === 'heal') {
      const m = this.mid(u), near = this.nums.find((q) => q.key === u.key && q.kind === 'heal' && this.now - q.t0 < 0.4);
      if (near) near.n += e.n; else this.nums.push({ key: u.key, kind: 'heal', n: e.n, x: m.x, y: m.y - 22, t0: this.now, dur: 0.9 });
      this.spark(m.x, m.y, '#7dffa0', 3, 50);
    } else if (e.type === 'die') { const m = this.mid(u); this.v(u).die = this.now; this.spark(m.x, m.y, '#d8d8e8', 12, 110, 4); }
    else if (e.type === 'cast') {
      this.v(u).cast = this.now; play('cast');
      const col = castColor(u);
      this.addFx(0.5, (k) => { const p = this.pos(u); ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = col; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 20 + 38 * k, 8 + 15 * k, 0, 0, TAU); ctx.stroke(); ctx.restore(); }, true);
      if (u.def.cost >= 3) this.nums.push({ key: u.key, kind: 'name', text: e.name, t0: this.now, dur: 1.1, ally: this.side(u) === 0 });
    } else if (e.type === 'attack') {
      const tg = this.unit(e.to); this.v(u).atk = this.now; this.v(u).to = tg;
      if (e.proj) {
        const col = COL[e.proj] || '#fff', a = this.mid(u);
        if (e.proj === 'bolt') this.addFx(0.16, (k) => { const b = this.mid(tg); ctx.save(); ctx.globalAlpha = 1 - k; bolt(a.x, a.y, b.x, b.y, col, 1.6); ctx.restore(); });
        else this.addFx(e.dur, (k) => { const b = this.mid(tg); this.missile(a, b, k, col, 9); });
      } else this.addFx(0.22, (k) => { if (k < 0.45) return; const b = this.mid(tg); this.slash(b, (k - 0.45) / 0.55, '#fff', u.key % 3, 0.7); });
    } else if (e.type === 'blink') {
      const a = this.at({ r: e.r, c: e.c }), b = this.at({ r: e.r2, c: e.c2 });
      for (const q of [a, b]) { const p = cell(q.r, q.c); this.spark(p.x, p.y - 30, '#a78bff', 12, 100, 4); this.addFx(0.35, (k) => glow(p.x, p.y - 30, 60 * (1 - k * 0.5), '#7a4dff', (1 - k) * 0.6)); }
    } else if (e.type === 'fx') this.effect(e, u);
  }
  missile(a, b, k, col, r, arc = 0) {
    const pt = (q) => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q - Math.sin(q * Math.PI) * arc });
    for (let i = 4; i >= 0; i--) { const p = pt(Math.max(0, k - i * 0.06)); glow(p.x, p.y, r * (1.5 - i * 0.2), col, 1 - i * 0.2); }
  }
  slash(p, k, col, n, s = 1) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate([-0.7, 0.8, 0.05][n % 3]); ctx.globalAlpha = 1 - k; ctx.globalCompositeOperation = 'lighter';
    const R = 42 * s; ctx.beginPath(); ctx.moveTo(-R, 0); ctx.quadraticCurveTo(0, -16 * s, R, 0); ctx.quadraticCurveTo(0, -4 * s + 16 * s * k, -R, 0);
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12 * scale; ctx.fill(); ctx.restore();
  }
  area(r, c, rad) { const a = this.at({ r, c }), p = cell(a.r, a.c); return { ...p, rx: (rad + 0.5) * 88 * p.s, ry: (rad + 0.5) * 62 * p.s }; }

  effect(e, u) {
    const col = COL[e.col] || '#fff';
    switch (e.k) {
      case 'proj': { const s = this.unit(e.from), t = this.unit(e.to), a = this.mid(s); this.addFx(e.dur, (k) => this.missile(a, this.mid(t), k, col, e.big ? 24 : 12, 18)); break; }
      case 'lob': { const a = this.mid(this.unit(e.from)), b = this.area(e.r, e.c, 0); this.addFx(e.dur, (k) => this.missile(a, b, k, col, 20, 90)); break; }
      case 'burst': {
        const p = this.area(e.r, e.c, e.rad); play('boom'); this.spark(p.x, p.y - 10, col, 12 + e.rad * 8, 130, 5);
        this.addFx(0.5, (k) => { ctx.save(); ctx.globalAlpha = (1 - k) * 0.75; ctx.strokeStyle = col; ctx.lineWidth = 10 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * (0.3 + 0.7 * k), p.ry * (0.3 + 0.7 * k), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha *= 0.35; ctx.fillStyle = col; ctx.fill(); ctx.restore(); }, true);
        this.addFx(0.3, (k) => glow(p.x, p.y - 15, p.rx * 0.8, col, (1 - k) * 0.7)); break;
      }
      case 'pool': {
        const p = this.area(e.r, e.c, e.rad);
        this.addFx(e.dur, (k, t) => { const a = Math.min(1, k * 8, (1 - k) * 6); ctx.save(); ctx.globalAlpha = a * 0.45; ctx.fillStyle = e.col ? col : '#7fd62a'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = e.col ? '#fff' : '#d4ff7a'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = a * 0.8;
          for (let i = 0; i < 9; i++) { const q = (t * 0.7 + i * 0.37) % 1, an = i * 2.4; ctx.beginPath(); ctx.arc(p.x + Math.cos(an) * p.rx * 0.7 * ((i % 4) / 4 + 0.2), p.y + Math.sin(an) * p.ry * 0.7 * ((i % 3) / 3 + 0.2), 7 * q, 0, TAU); ctx.globalAlpha = a * (1 - q); ctx.stroke(); } ctx.restore(); }, true); break;
      }
      case 'cloud': this.addFx(e.dur, (k, t) => { if (!u.alive) return; const p = this.pos(u), a = Math.min(1, k * 6, (1 - k) * 4) * 0.3;
        for (let i = 0; i < 9; i++) { const an = i * 0.7 + t * 0.6, d = 0.35 + 0.5 * ((i * 0.37) % 1); const x = p.x + Math.cos(an) * 115 * p.s * d, y = p.y - 14 + Math.sin(an) * 72 * p.s * d, r = 44 * p.s; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#b6ec5a'); g.addColorStop(1, 'transparent'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); } ctx.globalAlpha = 1; }); break;
      case 'shield': this.addFx(0.45, (k) => { const m = this.mid(u); ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(m.x, m.y, 44 * m.s * (1.5 - k * 0.5), 52 * m.s * (1.5 - k * 0.5), 0, 0, TAU); ctx.stroke(); ctx.restore(); }); break;
      case 'freeze': this.addFx(e.dur, (k) => { if (!u.alive) return; const p = this.pos(u), h = unitHeight(u.id, u.star, p.s, u.def); ctx.save(); ctx.globalAlpha = 0.5 * Math.min(1, (1 - k) * 5); ctx.fillStyle = '#b8f0ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); const w = 38 * p.s; [[-1, 0], [-0.9, -0.6], [-0.3, -1.1], [0.35, -1], [0.95, -0.55], [1, 0]].forEach(([a, b]) => ctx.lineTo(p.x + a * w, p.y + 6 + b * h)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }); break;
      case 'web': this.addFx(e.dur, (k) => { if (!u.alive) return; const m = this.mid(u); ctx.save(); ctx.globalAlpha = 0.85 * Math.min(1, (1 - k) * 5); ctx.strokeStyle = '#f0fbe4'; ctx.lineWidth = 1.6; const R = 42 * m.s;
        for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + Math.cos(a) * R, m.y + Math.sin(a) * R); ctx.stroke(); }
        for (const q of [0.35, 0.65, 0.95]) { ctx.beginPath(); for (let i = 0; i <= 8; i++) ctx.lineTo(m.x + Math.cos((i * TAU) / 8) * R * q, m.y + Math.sin((i * TAU) / 8) * R * q); ctx.stroke(); } ctx.restore(); }); break;
      case 'slash': this.addFx(0.26, (k) => this.slash(this.mid(u), k, col, e.n || 0, 1.15)); break;
      case 'chain': { const us = [e.from, ...e.keys].map((q) => this.unit(q)); play('boom');
        this.addFx(0.5, (k) => { ctx.save(); for (let i = 1; i < us.length; i++) { const st = (i - 1) * 0.1; if (k < st) break; const a = this.mid(us[i - 1]), b = this.mid(us[i]); ctx.globalAlpha = Math.max(0, 1 - (k - st) * 1.6); bolt(a.x, a.y, b.x, b.y, '#7db4ff', 2.6); glow(b.x, b.y, 42, '#7db4ff', ctx.globalAlpha * 0.8); } ctx.restore(); }); break; }
      case 'beam': { const a = this.area(e.r, e.c, 0), b = this.area(e.r2, e.c2, 0), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, L = 620, x1 = a.x + ((b.x - a.x) / d) * L, y1 = a.y + ((b.y - a.y) / d) * L; play('boom');
        this.addFx(0.5, (k) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          const g = ctx.createLinearGradient(a.x, a.y, x1, y1); g.addColorStop(0, '#c9a0ff'); g.addColorStop(0.4, '#7de8ff'); g.addColorStop(0.75, '#ff9ae8'); g.addColorStop(1, 'transparent');
          for (const [w, al] of [[34, 0.25], [18, 0.5], [6, 1]]) { ctx.globalAlpha = al * (1 - k); ctx.strokeStyle = w === 6 ? '#fff' : g; ctx.lineWidth = w * (1 - k * 0.6); ctx.beginPath(); ctx.moveTo(a.x, a.y - 36); ctx.lineTo(w === 6 ? (a.x + x1) / 2 : x1, w === 6 ? (a.y + y1) / 2 - 36 : y1 - 36); ctx.stroke(); } ctx.restore(); }); break; }
      case 'breath': { const bc = COL[e.col] || '#8fe02c', a = this.mid(u), b = this.area(e.r2, e.c2, 0), an = Math.atan2(b.y - 30 - a.y, b.x - a.x); play('boom');
        this.addFx(0.6, (k) => { for (let i = 0; i < 26; i++) { const q = (i / 26 + k * 0.9) % 1, d = q * 250 * Math.min(1, k * 2.4), sp = ((i * 0.618) % 1 - 0.5) * 1.1; glow(a.x + Math.cos(an + sp) * d, a.y + Math.sin(an + sp) * d * 0.8, 10 + 34 * q, bc, (1 - k) * (1 - q * 0.6) * 0.6); } }); break; }
      case 'hole': { const p = this.area(e.r, e.c, e.rad); play('boom');
        this.addFx(e.dur, (k, t) => { const a = Math.min(1, k * 6, (1 - k) * 4), R = 46 * a; ctx.save(); ctx.translate(p.x, p.y - 24); ctx.globalAlpha = a;
          for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(t * 5 + (i * TAU) / 5); ctx.strokeStyle = i % 2 ? '#d07bff' : '#7a3cf0'; ctx.lineWidth = 6; ctx.beginPath(); for (let q = 0; q <= 14; q++) { const an = q * 0.17, d = R + (q / 14) * p.rx * 0.55; ctx.lineTo(Math.cos(an) * d, Math.sin(an) * d * 0.7); } ctx.stroke(); ctx.restore(); }
          ctx.fillStyle = '#07020f'; ctx.shadowColor = '#b65cff'; ctx.shadowBlur = 26 * scale; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.85, 0, 0, TAU); ctx.fill(); ctx.restore(); }); break; }
      case 'reap': { play('boom'); this.addFx(0.45, (k) => { const p = this.pos(u), R = 190 * p.s; ctx.save(); ctx.translate(p.x, p.y - 18); ctx.scale(1, 0.62); ctx.rotate(-2.4 + k * 6.6); ctx.globalAlpha = 1 - k * 0.7; ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, R * 0.45, 0, 0, R); g.addColorStop(0, 'transparent'); g.addColorStop(0.75, '#58b41a'); g.addColorStop(1, '#e2ff9a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, -1.5, 0); ctx.arc(0, 0, R * 0.5, 0, -1.2, true); ctx.closePath(); ctx.fill(); ctx.restore(); }); break; }
      case 'time': this.addFx(Math.min(2.2, e.dur), (k, t) => { const a = Math.min(1, k * 6, (1 - k) * 3), x = 672, y = 350; ctx.save(); ctx.globalAlpha = a * 0.16; ctx.fillStyle = '#ffcf6b'; ctx.fillRect(0, 0, W, 660); ctx.globalAlpha = a * 0.8; ctx.translate(x, y); ctx.scale(1, 0.62); ctx.strokeStyle = '#ffdf95'; ctx.lineWidth = 4;
        for (const R of [120, 230, 245]) { ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); } for (let i = 0; i < 12; i++) { const q = (i * TAU) / 12; ctx.beginPath(); ctx.moveTo(Math.cos(q) * 200, Math.sin(q) * 200); ctx.lineTo(Math.cos(q) * 226, Math.sin(q) * 226); ctx.stroke(); }
        ctx.lineWidth = 7; for (const [w, L] of [[-2.5, 180], [-0.4, 110]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * w) * L, Math.sin(t * w) * L); ctx.stroke(); } ctx.restore(); }); break;
      case 'angel': this.addFx(1, (k) => { const m = this.mid(u); glow(m.x, m.y, 80, '#ffe07a', Math.sin(k * Math.PI)); }); break;
      case 'healwave': { const p = this.area(e.r, e.c, e.rad); this.addFx(0.6, (k) => { ctx.save(); ctx.globalAlpha = (1 - k) * 0.6; ctx.strokeStyle = '#8dffb0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * k, p.ry * k, 0, 0, TAU); ctx.stroke(); ctx.restore(); }, true); break; }
    }
  }

  draw(dt) {
    const run = (under) => { for (const f of this.fx) if (!!f.under === under) f.draw(Math.min(1, (this.now - f.t0) / f.dur), this.now); };
    run(true);
    const list = this.sim.units.filter((u) => u.alive || (this.v(u).die && this.now - this.v(u).die < 0.45)).map((u) => ({ u, p: this.pos(u) })).sort((a, b) => a.p.y - b.p.y);
    const bars = []; this.hits = [];
    for (const { u, p } of list) {
      const v = this.v(u), ally = this.side(u) === 0;
      v.hp += (u.hp - v.hp) * Math.min(1, dt * 14); v.mana += (u.mana - v.mana) * Math.min(1, dt * 14); v.flash = Math.max(0, v.flash - dt * 7);
      let ox = 0, oy = -(p.hop || 0) * 9, sx = 1, sy = 1, rot = 0, alpha = u.ghost ? 0.62 : 1;
      const q = (this.now - v.atk) / 0.26;
      if (q < 1 && v.to) { const t = this.pos(v.to), d = Math.hypot(t.x - p.x, t.y - p.y) || 1, m = Math.sin(q * Math.PI) * (u.def.range > 1 ? -6 : 22); ox += ((t.x - p.x) / d) * m; oy += ((t.y - p.y) / d) * m; }
      const c = (this.now - v.cast) / 0.5; if (c < 1) { const m = Math.sin(c * Math.PI); sy += m * 0.12; sx -= m * 0.04; oy -= m * 8; }
      if (u.untarget > this.sim.t) alpha = 0.45;
      if (u.born > 0 && this.now - u.born < 0.3) { const b = Math.max(0.05, (this.now - u.born) / 0.3); sx *= b; sy *= b; }
      if (!u.alive) { const d = (this.now - v.die) / 0.45; alpha *= 1 - d; rot = d * 0.5 * (ally ? -1 : 1); sy *= 1 - d * 0.4; }
      if (this.sim.over && u.alive) oy -= Math.abs(Math.sin((this.now - this.done) * 6 + u.key)) * 12;
      const stunned = u.stun > this.sim.t && !this.sim.over;
      if (u.alive && u.chill > this.sim.t) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#9fe6ff'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 36 * p.s, 14 * p.s, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      if (u.alive && u.burn && !this.sim.over && Math.random() < 0.12) this.spark(p.x + (Math.random() - 0.5) * 40, p.y - 20, '#ff8b3a', 1, 40, 4);
      const h = drawUnit({ id: u.id, def: u.def, star: u.star, x: p.x, y: p.y, s: p.s, ox, oy, sx, sy, rot, alpha, flash: v.flash * 0.65, face: this.flip ? -u.face : u.face, t: stunned ? 0 : this.now, seed: u.key,
        glow: c < 1 ? castColor(u) : u.ghost ? '#9a5cff' : null });
      this.hits.push({ x: p.x, y: p.y - h / 2, w: (u.def.wide ? 64 : 36) * p.s, h: h / 2 + 8, u });
      if (u.alive) bars.push(() => {
        const y = p.y - h - 14 * p.s, s = u.summon ? p.s * 0.62 : p.s;
        drawBar({ hp: v.hp, maxHp: u.maxHp, mana: v.mana, maxMana: u.maxMana, shield: this.sim.shieldOf(u) }, p.x, y, s, ally, true);
        if (u.star > 1 && !u.summon) drawStars(u.star, p.x, y - 7 * s, s * 0.85);
        u.items.forEach((it, i) => drawItem(it, p.x + (i - (u.items.length - 1) / 2) * 17 * p.s, y + 22 * p.s, 7.5 * p.s));
        if (u.poison) { const X = p.x + 41 * s; ctx.fillStyle = '#17240a'; ctx.beginPath(); ctx.arc(X, y + 5 * s, 8.5 * s, 0, TAU); ctx.fill(); ctx.strokeStyle = ctx.fillStyle = '#b4f04e'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.font = `700 ${12 * s}px "Alegreya Sans"`; ctx.textAlign = 'center'; ctx.fillText(u.poison.n, X, y + 9 * s); }
        if (stunned) for (let i = 0; i < 3; i++) { const a = this.now * 4 + (i * TAU) / 3; drawStar(p.x + Math.cos(a) * 22 * s, p.y - h + 2 + Math.sin(a) * 6 * s, 5 * s, '#ffe066'); }
      });
    }
    run(false);
    for (const p of this.parts) { ctx.globalAlpha = 1 - p.age / p.life; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    bars.forEach((f) => f());
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const n of this.nums) {
      const k = (this.now - n.t0) / n.dur; ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
      let x = n.x, y, txt, col, size;
      if (n.kind === 'name') { const u = this.unit(n.key), p = this.pos(u); x = p.x; y = p.y - unitHeight(u.id, u.star, p.s, u.def) - 34 * p.s - k * 8; txt = n.text; size = 16; col = n.ally ? '#ffe9a8' : '#ffc0b8'; }
      else { y = n.y - k * 34; txt = (n.kind === 'heal' ? '+' : '') + Math.round(n.n); size = Math.min(30, 13 + Math.sqrt(n.n) * 0.42) * (n.crit ? 1.25 : 1); col = { phys: '#ffb066', magic: '#b9b2ff', true: '#fff', poison: '#a9ee45', burn: '#ff8a5c', heal: '#79f29b' }[n.kind]; if (n.kind === 'poison') size *= 0.85; }
      ctx.font = `800 ${size}px "Alegreya Sans SC"`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,10,18,.85)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y);
    }
    ctx.globalAlpha = 1;
  }
}

// ── Image complète ──
const anim = new Map(); // position lissée des unités hors combat
export const hits = []; // zones cliquables { x, y, w, h, uid | item }
export const spots = []; // zones à simple description { x, y, w, h, chest | mob }
const chestPop = new Map();
function drawChests(list, n, who, t) {
  for (let i = 0; i < 5; i++) {
    const q = list[i], k = who + i, on = i < n;
    spots.push({ x: q.x, y: q.y - 4, w: 26, h: 20, chest: i + 1, has: n });
    if (!on) { chestPop.delete(k); continue; }
    if (!chestPop.has(k)) chestPop.set(k, t);
    const a = Math.min(1, (t - chestPop.get(k)) / 0.35), z = a < 1 ? 0.5 + 0.5 * a + Math.sin(a * Math.PI) * 0.3 : 1, w = 50 * z, h = w * 0.833;
    glow(q.x, q.y - 12, 34, '#ffc94a', a < 1 ? 0.8 : 0.22 + 0.08 * Math.sin(t * 2.2 + i));
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 11, 24, 7, 0, 0, TAU); ctx.fill(); ctx.restore();
    if (ready(img.coffre)) ctx.drawImage(img.coffre, q.x - w / 2, q.y + 15 - h, w, h);
  }
}
export function drawScene(S, dt) {
  const t = performance.now() / 1000;
  ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, W, H);
  hits.length = 0; spots.length = 0;
  const p = S.viewed, drag = S.drag;
  if (!p) return;
  const mine = p.id === S.you, fight = S.fight;

  if (drag?.active) {
    if (drag.uid) {
      if (S.phase !== 'combat') for (let r = 3; r < 6; r++) for (let c = 0; c < 7; c++) { const on = drag.cell?.r === r && drag.cell?.c === c; hexPath(ctx, r, c, 0.97); ctx.fillStyle = on ? 'rgba(255,225,120,.5)' : 'rgba(90,225,255,.18)'; ctx.fill(); ctx.strokeStyle = on ? '#ffe17a' : 'rgba(150,240,255,.75)'; ctx.lineWidth = 2; ctx.stroke(); }
      BENCH.forEach((b, i) => { ctx.fillStyle = drag.bench === i ? 'rgba(255,225,120,.5)' : 'rgba(90,225,255,.16)'; ctx.fillRect(b.x - 37, 588, 74, 55); });
    }
  }

  if (S.phase !== 'end' && p.alive) drawChests(CHESTS, p.chests || 0, p.id + ':', t);
  if (fight) {
    const foe = S.players.find((x) => x.id === (fight.f.a === p.id ? fight.f.b : fight.f.a));
    if (foe?.alive) drawChests(CHESTS_TOP, foe.chests || 0, 'foe' + foe.id + ':', t);
  } else if (S.phase === 'plan' && S.type === 'pve') { // les monstres attendent déjà en face
    monstersFor(S.stage, S.round).units.map((u) => ({ u, q: cell(mirror(u).r, mirror(u).c) })).sort((x, y) => x.q.y - y.q.y).forEach(({ u, q }, i) => {
      const h = drawUnit({ id: u.id, star: 1, x: q.x, y: q.y, s: q.s, t, seed: i, face: -1 });
      spots.push({ x: q.x, y: q.y - h / 2, w: (MOBS[u.id].wide ? 64 : 36) * q.s, h: h / 2 + 8, mob: u });
    });
  }
  if (fight) { fight.update(dt); fight.draw(dt); }
  const units = [];
  const add = (u, pos) => {
    let a = anim.get(p.id + ':' + u.uid);
    if (!a) anim.set(p.id + ':' + u.uid, (a = { x: pos.x, y: pos.y, s: pos.s, pop: t, star: u.star }));
    if (a.star !== u.star) { a.star = u.star; a.pop = t; a.up = t; if (mine) play('star'); }
    const k = Math.min(1, dt * 18); a.x += (pos.x - a.x) * k; a.y += (pos.y - a.y) * k; a.s += (pos.s - a.s) * k; a.seen = t;
    units.push({ u, a });
  };
  if (!fight) p.board.forEach((u) => add(u, cell(u.r, u.c)));
  p.bench.forEach((u, i) => u && add(u, BENCH[i]));
  for (const [k, a] of anim) if (t - a.seen > 1) anim.delete(k);

  if (fight) {
    const oppId = fight.f.a === p.id ? fight.f.b : fight.f.a, opp = S.players.find((x) => x.id === oppId);
    opp?.bench.forEach((u, i) => u && drawUnit({ id: u.id, star: u.star, ...BENCH_TOP[i], t, seed: i, face: -1, alpha: 0.92 }));
  }
  units.sort((x, y) => x.a.y - y.a.y);
  for (const { u, a } of units) {
    const dragged = drag?.active && drag.uid === u.uid, hover = drag?.active && drag.item !== undefined && drag.over === u.uid;
    const pop = Math.min(1, (t - a.pop) / 0.25), b = pop < 1 ? 0.6 + 0.4 * pop + Math.sin(pop * Math.PI) * 0.15 : 1;
    const h = drawUnit({ id: u.id, star: u.star, x: a.x, y: a.y, s: a.s, t, seed: u.uid, alpha: dragged ? 0.3 : 1, sx: b, sy: b, glow: hover ? '#ffe17a' : S.selected === u.uid ? '#8fe9ff' : null });
    if (a.up && t - a.up < 0.9) { const k = (t - a.up) / 0.9; glow(a.x, a.y - h / 2, 95, '#ffd84d', 1 - k); for (let i = 0; i < 8; i++) { const q = (i * TAU) / 8 + k * 2; drawStar(a.x + Math.cos(q) * 80 * k, a.y - h / 2 + Math.sin(q) * 60 * k, 7 * (1 - k), '#ffe680'); } }
    if (!dragged) { drawStars(u.star, a.x, a.y - h - 9 * a.s, a.s); u.items.forEach((it, i) => drawItem(it, a.x + (i - (u.items.length - 1) / 2) * 23 * a.s, a.y + 8, 10.5 * a.s)); }
    hits.push({ x: a.x, y: a.y - h / 2, w: 38 * a.s, h: h / 2 + 10, uid: u.uid, unit: u });
  }
  if (mine && S.me && S.players.length && p.alive) { // réserve d'objets
    ctx.fillStyle = 'rgba(16,22,28,.72)'; ctx.beginPath(); ctx.roundRect(195, 213, 83, 194, 9); ctx.fill();
    for (let i = 0; i < 10; i++) { ctx.strokeStyle = 'rgba(143,163,181,.28)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(ITEMS[i].x - 16, ITEMS[i].y - 16, 32, 32, 6); ctx.stroke(); }
  }
  if (mine && S.me) S.me.items.forEach((it, i) => {
    const q = ITEMS[i]; if (!q) return;
    const r = 16;
    if (!(drag?.active && drag.item === i)) drawItem(it, q.x, q.y, r);
    hits.push({ x: q.x, y: q.y, w: 18, h: 18, item: i, id: it });
  });
  if (drag?.active) {
    if (drag.uid) { const s = 1.05; drawUnit({ id: drag.unit.id, star: drag.unit.star, x: drag.x, y: drag.y + 40, s, t, seed: 1 }); } else drawItem(drag.id, drag.x, drag.y, 22);
  }
}
