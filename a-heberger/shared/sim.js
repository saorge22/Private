// ─────────────────────────────────────────────────────────────
//  MOTEUR DE COMBAT, partagé par le serveur et le navigateur.
//  Le serveur calcule le vrai résultat ; chaque joueur rejoue le même combat
//  à partir des mêmes données et de la même graine (seed).
//  → Rien d'aléatoire hors de rng(), et pas de Math.sin/pow/hypot ici.
// ─────────────────────────────────────────────────────────────
import { UNITS, MOBS, SPIDERLING, TRAITS, STAR_HP, STAR_AD, POISON_MAX, itemStats, traitsOf, unitTraits, traitBonus } from './data.js';
import { augStats, augSum } from './augments.js';

export const ROWS = 6, COLS = 7, DT = 0.05;
const OVERTIME = 30, MAX_TIME = 45, MOVE_TIME = 0.42;

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hexagones : les rangées paires sont décalées d'une demi-case vers la gauche.
export function dist(a, b) {
  const qa = a.c - ((a.r - (a.r & 1)) >> 1), qb = b.c - ((b.r - (b.r & 1)) >> 1);
  const dq = qa - qb, dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}
export function neighbors(r, c) {
  const o = r & 1 ? 0 : -1;
  return [[r, c - 1], [r, c + 1], [r - 1, c + o], [r - 1, c + o + 1], [r + 1, c + o], [r + 1, c + o + 1]]
    .filter(([y, x]) => y >= 0 && y < ROWS && x >= 0 && x < COLS);
}
// Position « plate » d'une case, pour les cônes et les lignes
const px = (u) => [u.c + (u.r & 1 ? 0.5 : 0), u.r * 0.866];
export const mirror = (p) => ({ r: ROWS - 1 - p.r, c: COLS - 1 - p.c });
// Voisins dans un ordre identique vu de chaque camp, sinon un côté serait favorisé
const sideNeighbors = (side, r, c) => side === 0 ? neighbors(r, c)
  : neighbors(ROWS - 1 - r, COLS - 1 - c).map(([y, x]) => [ROWS - 1 - y, COLS - 1 - x]);

export class Sim {
  /** a, b : listes d'unités { uid, id, star, r, c, items } ; chaque camp est décrit vu d'en bas (rangées 3 à 5) */
  constructor({ seed, a, b, aa, ab }) { // aa, ab : optimisations de chaque camp
    this.rng = makeRng(seed);
    this.t = 0; this.units = []; this.later = []; this.zones = []; this.events = [];
    this.over = false; this.winner = null; this.nextUid = 1; this.nextTime = 6;
    this.traits = [traitsOf(a.filter((u) => !u.neutral)), traitsOf(b.filter((u) => !u.neutral))];
    this.augs = [aa || [], ab || []];
    this.active = this.traits.map((t) => Object.values(t).filter((x) => x.lvl > 0).length);
    this.fx = this.augs.map((l) => Object.fromEntries(['openShield', 'manaTick', 'regen', 'lastStand', 'boom', 'execute', 'revive', 'storm', 'ramp', 'glass'].map((k) => [k, augSum(l, 'fx', k)])));
    this.hasFx = this.fx.map((f) => Object.values(f).some(Boolean)); this.nextSec = 1; this.nextStorm = 4;
    a.forEach((u) => this.add(u, 0, u));
    b.forEach((u) => this.add(u, 1, mirror(u)));
    for (const u of this.units) if (this.fx[u.side].openShield) this.shield(u, this.fx[u.side].openShield, 8);
    // ordre d'action mélangé : aucun camp n'est avantagé
    this.order = this.units.slice();
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    // Assassins : bond derrière les lignes ennemies
    for (const u of this.units) if (u.lv.assassin) this.after(0.2 + this.rng() * 0.2, () => {
      if (!u.alive) return;
      const f = this.foes(u).sort((x, y) => dist(u, y) - dist(u, x) || x.key - y.key)[0];
      if (f && dist(u, f) > 1) { this.blink(u, f.r, f.c); u.target = f; this.faceTo(u, f); }
    });
    this.checkEnd();
  }

  add(src, side, pos, over) {
    const d = over?.def || UNITS[src.id] || MOBS[src.id], s = src.star - 1;
    const u = {
      key: this.nextUid++, uid: src.uid ?? null, id: src.id, def: d, star: src.star, side, r: pos.r, c: pos.c,
      items: (src.items || []).slice(), summon: !!over, neutral: !!src.neutral, ghost: over?.ghost || false, alive: true,
      hp: 0, maxHp: d.hp * STAR_HP[s] * (src.hpMul || 1), baseAd: d.ad * STAR_AD[s] * (src.adMul || 1),
      adPct: 0, ap: 100, asPct: 0, armor: d.armor, mr: d.mr, range: d.range,
      mana: d.mana[0], maxMana: d.mana[1], manaLock: 0,
      shields: [], stun: 0, untarget: 0, taunt: null, buffs: [], healCut: 0, shred: 0, shredPct: 0, auraMr: 0,
      poison: null, burn: null, cd: 0.2 + this.rng() * 0.3, castEnd: 0, move: null, target: null,
      attacks: 0, casts: 0, titan: 0, saved: false, face: side === 0 ? 1 : -1, dmg: 0, born: this.t,
      traits: over || src.neutral ? [] : unitTraits(src), lv: {}, chill: 0, chillPct: 0, crit: 0.25, critDmg: 1.4, rage: 0, vanished: false, reborn: false, regen: this.t + 1, vamp: 0, dmgPct: 0, reduce: 0, last: false,
    };
    if (over?.hp) { u.maxHp = over.hp; u.baseAd = over.ad; }
    for (const it of u.items) {
      const st = itemStats(it);
      u.adPct += st.ad || 0; u.asPct += st.as || 0; u.ap += st.ap || 0; u.mana += st.mana || 0;
      u.armor += st.armor || 0; u.mr += st.mr || 0; u.maxHp += st.hp || 0; u.range += st.range || 0;
    }
    if (!u.neutral && !u.summon) {
      const tr = this.traits[side], x = traitBonus(u.traits, tr);
      for (const t of u.traits) u.lv[t] = tr[t].lvl; // paliers actifs de ses propres familles
      u.ap += x.ap; u.maxHp += x.hp; u.armor += x.armor; u.mr += x.mr; u.adPct += x.ad; u.asPct += x.as;
      if (u.lv.assassin) { u.crit += TRAITS.assassin.crit[u.lv.assassin] / 100; u.critDmg += TRAITS.assassin.critDmg[u.lv.assassin] / 100; }
      if (this.augs[side].length) {
        const g = augStats(this.augs[side], d, src.r, this.active[side]);
        u.maxHp = (u.maxHp + g.hp) * (1 + g.hpPct / 100); u.adPct += g.ad; u.ap += g.ap; u.asPct += g.as; u.armor += g.armor; u.mr += g.mr;
        u.mana += g.mana; u.crit += g.crit / 100; u.vamp = g.vamp; u.dmgPct = g.dmg; u.reduce = g.reduce;
      }
    }
    if (u.maxMana) u.mana = Math.min(u.mana, u.maxMana);
    u.maxHp = Math.round(u.maxHp); u.hp = u.maxHp;
    if (this.fx[side].glass && !u.summon) u.hp *= this.fx[side].glass / 100;
    u.aura = u.items.filter((i) => i === 'larme+ceinture' || i === 'armure+ceinture' || i === 'baguette+larme').map((i) => ({ i, next: i === 'armure+ceinture' ? 1 : i === 'larme+ceinture' ? 4 : 5 }));
    this.units.push(u);
    return u;
  }

  has(u, item) { return u.items.includes(item); }
  foes(u) { return this.units.filter((x) => x.alive && x.side !== u.side); }
  allies(u) { return this.units.filter((x) => x.alive && x.side === u.side); }
  around(p, rad, list) { return list.filter((x) => dist(p, x) <= rad); }
  free(r, c) { return !this.units.some((x) => x.alive && x.r === r && x.c === c); }
  emit(type, o) { this.events.push({ type, t: this.t, ...o }); }
  after(dt, fn) { this.later.push({ at: this.t + dt, fn }); }
  shieldOf(u) { return u.shields.reduce((s, x) => s + x.n, 0); }
  ad(u) { return u.baseAd * (1 + u.adPct / 100); }
  as(u) {
    let p = u.asPct;
    for (const b of u.buffs) if (b.until > this.t) p += b.as;
    return Math.min(3, u.def.as * (1 + p / 100) * (u.chill > this.t ? 1 - u.chillPct / 100 : 1));
  }

  // Case libre la plus proche d'un point (parcours en largeur)
  nearestFree(side, r, c, max = 9) {
    const seen = new Set([r * COLS + c]);
    let front = [[r, c]];
    for (let d = 0; d <= max && front.length; d++) {
      for (const [y, x] of front) if (this.free(y, x)) return { r: y, c: x };
      const nx = [];
      for (const [y, x] of front) for (const n of sideNeighbors(side, y, x)) {
        const k = n[0] * COLS + n[1];
        if (!seen.has(k)) { seen.add(k); nx.push(n); }
      }
      front = nx;
    }
    return null;
  }

  deal(src, dst, n, kind, o = {}) {
    if (!dst.alive || n <= 0) return 0;
    if (dst.untarget > this.t && !o.dot) return 0;
    if (src && this.has(src, 'epee+arc') && dst.maxHp > 1500) n *= 1.25;
    if (src && !o.dot) {
      if (src.lv.ombre) n *= 1 + TRAITS.ombre.dmg[src.lv.ombre] / 100;
      if (src.lv.givre && dst.chill > this.t) n *= 1 + TRAITS.givre.dmg[src.lv.givre] / 100;
    }
    if (src?.dmgPct) n *= 1 + src.dmgPct / 100;
    if (dst.reduce) n *= 1 - dst.reduce / 100;
    let res = kind === 'phys' ? dst.armor : kind === 'magic' ? dst.mr : 0;
    if (dst.shred > this.t) res *= 1 - dst.shredPct / 100;
    if (kind === 'magic' && dst.auraMr > this.t) res *= 0.7;
    n *= 100 / (100 + res);
    if (this.t > OVERTIME) n *= 1 + (this.t - OVERTIME) * 0.5;
    const full = n;
    for (const s of dst.shields) {
      const k = Math.min(s.n, n); s.n -= k; n -= k;
      if (n <= 0) break;
    }
    dst.shields = dst.shields.filter((s) => s.n > 0);
    const lost = Math.min(n, dst.hp);
    dst.hp -= n;
    if (src) {
      src.dmg += full;
      if (this.has(src, 'epee+baguette') && src.alive) this.heal(src, full * 0.22, true);
      if (src.vamp && src.alive) this.heal(src, (full * src.vamp) / 100, true);
    }
    if (dst.maxMana && this.t >= dst.manaLock) dst.mana = Math.min(dst.maxMana, dst.mana + Math.min(40, (lost / dst.maxHp) * 60));
    this.emit('dmg', { key: dst.key, n: full, kind: o.dot || kind, crit: o.crit });
    if (dst.hp > 0 && dst.hp < dst.maxHp * 0.4 && !dst.saved && this.has(dst, 'epee+armure')) {
      dst.saved = true; dst.untarget = this.t + 1; dst.stun = 0; dst.poison = null; dst.burn = null;
      this.emit('fx', { k: 'angel', key: dst.key });
      this.heal(dst, dst.maxHp * 0.25);
    }
    if (dst.hp > 0 && dst.hp < dst.maxHp * 0.5 && !dst.vanished && dst.lv.ombre) {
      dst.vanished = true; dst.untarget = this.t + 1; dst.stun = 0;
      this.emit('fx', { k: 'burst', r: dst.r, c: dst.c, rad: 0.5, col: 'shadow' });
    }
    const ex = src && !src.summon && this.fx[src.side].execute;
    if (ex && dst.hp > 0 && src.side !== dst.side && dst.hp < (dst.maxHp * ex) / 100) { dst.hp = 0; this.emit('fx', { k: 'slash', key: dst.key, n: 0, col: 'blood' }); }
    if (dst.hp <= 0) this.kill(dst, src);
    return full;
  }

  kill(u, by) {
    const fx = this.fx[u.side], undead = u.lv.mortvivant && !u.reborn;
    if (undead || (fx.revive > 0 && !u.summon && !u.risen)) {
      if (undead) { u.reborn = true; u.hp = (u.maxHp * TRAITS.mortvivant.revive[u.lv.mortvivant]) / 100; }
      else { u.risen = true; fx.revive--; u.hp = u.maxHp * 0.45; } // optimisation Nécromancie
      u.poison = u.burn = null; u.untarget = this.t + 0.7; u.stun = this.t + 0.7; u.castEnd = 0;
      this.emit('fx', { k: 'angel', key: u.key }); return;
    }
    u.hp = 0; u.alive = false;
    this.emit('die', { key: u.key, by: by?.key });
    if (fx.boom && !u.summon) {
      this.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 1, col: 'fire' });
      for (const v of this.around(u, 1, this.foes(u))) this.deal(u, v, (u.maxHp * fx.boom) / 100, 'magic');
    }
    const foeSide = 1 - u.side;
    if (u.poison && this.traits[foeSide].poison.lvl >= 4) {
      const n = Math.ceil(u.poison.n / 2), src = u.poison.src;
      this.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 1, col: 'poison' });
      for (const v of this.around(u, 1, this.allies(u))) this.poison(src, v, n);
    }
  }

  heal(u, n, quiet) {
    if (!u.alive) return;
    if (u.healCut > this.t || (u.poison && this.traits[1 - u.side].poison.lvl >= 3)) n *= 0.5;
    if (this.t > OVERTIME) n *= Math.max(0, 1 - (this.t - OVERTIME) / 5); // prolongation : les soins s'éteignent
    n = Math.min(n, u.maxHp - u.hp);
    if (n <= 0) return;
    u.hp += n;
    if (!quiet || n > 25) this.emit('heal', { key: u.key, n });
  }
  shield(u, n, dur) { u.shields.push({ n, until: this.t + dur }); this.emit('fx', { k: 'shield', key: u.key, dur }); }
  stun(u, s) {
    if (u.untarget > this.t) return;
    u.stun = Math.max(u.stun, this.t + s); u.castEnd = 0;
  }
  poison(src, dst, n = 1) {
    if (!dst.alive || dst.untarget > this.t) return;
    // le poison profite de la puissance et de l'attaque bonus (objets) de celui qui l'applique
    const dps = TRAITS.poison.dps[src.neutral ? 0 : this.traits[src.side].poison.lvl] * Math.max(0.5, 1 + (src.ap - 100) / 100 + src.adPct / 100);
    if (!dst.poison) dst.poison = { n: 0, next: this.t + 0.5, dps, src };
    dst.poison.n = Math.min(POISON_MAX, dst.poison.n + n);
    dst.poison.until = this.t + 4; dst.poison.dps = Math.max(dps, dst.poison.dps); dst.poison.src = src;
  }
  burn(src, dst, pct, dur) {
    if (!dst.alive) return;
    if (!dst.burn || dst.burn.until <= this.t) dst.burn = { next: this.t + 1, pct: 0, until: 0 };
    dst.burn.pct = Math.max(dst.burn.pct, pct); dst.burn.until = Math.max(dst.burn.until, this.t + dur); dst.burn.src = src;
    dst.healCut = Math.max(dst.healCut, this.t + dur);
  }

  chill(dst, pct, dur) {
    if (!dst.alive || dst.untarget > this.t) return;
    dst.chillPct = dst.chill > this.t ? Math.max(dst.chillPct, pct) : pct;
    dst.chill = Math.max(dst.chill, this.t + dur);
  }
  /** Effets de famille déclenchés par chaque attaque ou sort */
  onHit(u, f) {
    if (u.lv.givre) this.chill(f, TRAITS.givre.slow[u.lv.givre], 2.5);
    if (u.lv.braise) this.burn(u, f, TRAITS.braise.burn[u.lv.braise], 3);
  }

  // ── Boucle ──
  step() {
    if (this.over) return;
    this.t += DT;
    if (this.later.length) {
      const due = this.later.filter((x) => x.at <= this.t + 1e-9);
      if (due.length) {
        this.later = this.later.filter((x) => x.at > this.t + 1e-9);
        due.sort((x, y) => x.at - y.at).forEach((x) => x.fn());
      }
    }
    if (this.t >= this.nextTime) { // famille Éternel
      this.nextTime += 6;
      for (const side of [0, 1]) {
        const l = this.traits[side].eternel.lvl;
        if (l) for (const u of this.units) if (u.alive && u.side === side && !u.summon) {
          this.heal(u, (u.maxHp * TRAITS.eternel.heal[l]) / 100); u.mana = Math.min(u.maxMana, u.mana + TRAITS.eternel.mana[l]);
          this.emit('fx', { k: 'healwave', r: u.r, c: u.c, rad: 0.5 });
        }
      }
    }
    if (this.hasFx[0] || this.hasFx[1]) this.teamFx();
    for (const z of this.zones) if (z.next <= this.t && z.until >= this.t) { z.next += 0.5; z.tick(); }
    this.zones = this.zones.filter((z) => z.until > this.t);
    for (const u of this.order) if (u.alive) this.update(u);
    this.checkEnd();
  }

  /** Optimisations qui agissent pendant le combat */
  teamFx() {
    const sec = this.t >= this.nextSec, storm = this.t >= this.nextStorm;
    if (sec) this.nextSec += 1;
    if (storm) this.nextStorm += 4;
    for (const side of [0, 1]) {
      const f = this.fx[side];
      if (!this.hasFx[side]) continue;
      const own = this.units.filter((u) => u.alive && u.side === side && !u.summon);
      if (sec) for (const u of own) {
        if (f.regen) this.heal(u, (u.maxHp * f.regen) / 100, true);
        if (f.manaTick && u.maxMana && this.t >= u.manaLock) u.mana = Math.min(u.maxMana, u.mana + f.manaTick);
        if (f.ramp) { u.adPct += f.ramp; u.ap += f.ramp; }
      }
      if (f.lastStand && own.length === 1 && !own[0].last && this.units.some((u) => !u.alive && u.side === side && !u.summon)) {
        const u = own[0]; u.last = true; u.asPct += 120; u.reduce = 100 - (100 - u.reduce) * 0.5; this.heal(u, u.maxHp * 0.6); this.emit('fx', { k: 'angel', key: u.key });
      }
      if (storm && f.storm) for (const v of this.units.filter((x) => x.alive && x.side !== side)) {
        this.emit('fx', { k: 'burst', r: v.r, c: v.c, rad: 0.5, col: 'bolt' });
        this.deal(null, v, (v.maxHp * f.storm) / 100, 'magic');
      }
    }
  }

  update(u) {
    const t = this.t;
    if (u.shields.length) u.shields = u.shields.filter((s) => s.until > t);
    if (u.buffs.length) u.buffs = u.buffs.filter((b) => b.until > t);
    if (u.poison) {
      const p = u.poison;
      if (p.until < t) u.poison = null;
      else if (p.next <= t) { p.next += 0.5; this.deal(p.src, u, (p.dps * p.n) / 2, 'magic', { dot: 'poison' }); }
    }
    if (u.alive && u.burn) {
      const b = u.burn;
      if (b.until < t) u.burn = null;
      else if (b.next <= t) { b.next += 1; this.deal(b.src, u, (u.maxHp * b.pct) / 100, 'true', { dot: 'burn' }); }
    }
    if (!u.alive) return;
    if (u.lv.sylvestre && t >= u.regen) { u.regen += 1; this.heal(u, (u.maxHp * TRAITS.sylvestre.regen[u.lv.sylvestre]) / 100, true); }
    for (const a of u.aura) if (a.next <= t) {
      if (a.i === 'armure+ceinture') { a.next += 1; this.around(u, 2, this.foes(u)).forEach((f) => this.burn(u, f, 1, 1.5)); }
      else if (a.i === 'larme+ceinture') {
        a.next += 4; this.emit('fx', { k: 'healwave', r: u.r, c: u.c, rad: 1 });
        this.around(u, 1, this.allies(u)).forEach((f) => this.heal(f, (f.maxHp - f.hp) * 0.12));
      } else { a.next += 5; u.ap += 20; }
    }
    if (this.has(u, 'baguette+armure')) this.around(u, 2, this.foes(u)).forEach((f) => { f.auraMr = t + 0.2; });

    if (u.cd > 0) u.cd -= DT;
    if (u.move) { if (t >= u.move.t1) u.move = null; else return; }
    if (u.stun > t || u.castEnd > t) return;

    const tg = this.pickTarget(u);
    if (!tg) return;
    const d = dist(u, tg);
    if (d <= u.range) {
      this.faceTo(u, tg);
      if (u.maxMana && u.mana >= u.maxMana && u.def.ability) return this.cast(u, tg);
      if (u.cd <= 0) this.attack(u, tg);
    } else this.walk(u, tg);
  }

  faceTo(u, v) {
    const dx = px(v)[0] - px(u)[0];
    if (dx > 0.1) u.face = 1; else if (dx < -0.1) u.face = -1;
  }

  pickTarget(u) {
    const foes = this.foes(u).filter((f) => f.untarget <= this.t);
    if (!foes.length) return null;
    if (u.taunt && u.taunt.until > this.t && u.taunt.by.alive && u.taunt.by.untarget <= this.t) return (u.target = u.taunt.by);
    if (u.target && u.target.alive && u.target.untarget <= this.t && dist(u, u.target) <= u.range) return u.target;
    let best = null, bd = 99;
    for (const f of foes) { const d = dist(u, f); if (d < bd || (d === bd && f.hp < best.hp)) { bd = d; best = f; } }
    return (u.target = best);
  }

  walk(u, tg) {
    // Plus court chemin vers une case libre à portée de la cible
    const key = (r, c) => r * COLS + c;
    const busy = new Set(this.units.filter((x) => x.alive && x !== u).map((x) => key(x.r, x.c)));
    const prev = new Map([[key(u.r, u.c), null]]);
    let front = [[u.r, u.c]], goal = null, close = null, cd = dist(u, tg);
    while (front.length && !goal) {
      const nx = [];
      for (const [r, c] of front) {
        for (const [y, x] of sideNeighbors(u.side, r, c)) {
          const k = key(y, x);
          if (prev.has(k) || busy.has(k)) continue;
          prev.set(k, [r, c]);
          const d = dist({ r: y, c: x }, tg);
          if (d <= u.range) { goal = [y, x]; break; }
          if (d < cd) { cd = d; close = [y, x]; }
          nx.push([y, x]);
        }
        if (goal) break;
      }
      front = nx;
    }
    let cur = goal || close;
    if (!cur) return;
    for (let p = prev.get(key(cur[0], cur[1])); p && !(p[0] === u.r && p[1] === u.c); p = prev.get(key(p[0], p[1]))) cur = p;
    u.move = { r: u.r, c: u.c, t0: this.t, t1: this.t + MOVE_TIME };
    this.faceTo(u, { r: cur[0], c: cur[1] });
    u.r = cur[0]; u.c = cur[1];
  }
  blink(u, r, c) {
    const p = this.nearestFree(u.side, r, c);
    if (!p) return;
    this.emit('blink', { key: u.key, r: u.r, c: u.c, r2: p.r, c2: p.c });
    u.r = p.r; u.c = p.c; u.move = null;
  }

  attack(u, tg) {
    u.cd = 1 / this.as(u); u.attacks++;
    const crit = this.rng() < u.crit;
    if (this.has(u, 'arc+baguette')) u.asPct += 5;
    if (u.lv.guerrier && u.rage < 10) { u.rage++; u.asPct += TRAITS.guerrier.rage[u.lv.guerrier]; }
    this.titan(u);
    const delay = u.def.range > 1 ? 0.1 + dist(u, tg) * 0.07 : 0.12;
    this.emit('attack', { key: u.key, to: tg.key, dur: delay, proj: u.def.proj || null });
    this.after(delay, () => {
      if (!tg.alive) return;
      const ad = this.ad(u);
      this.deal(u, tg, ad * (crit ? u.critDmg : 1), 'phys', { crit });
      this.onHit(u, tg);
      if (u.lv.poison) this.poison(u, tg);
      this.titan(tg);
      if (this.has(tg, 'armure+armure')) this.deal(tg, u, 60, 'magic');
      if (this.has(u, 'epee+ceinture')) for (const f of this.around(tg, 1, this.foes(u))) this.deal(u, f, u.maxHp * 0.03, 'phys');
      if (this.has(u, 'arc+larme') && u.attacks % 3 === 0) {
        const near = this.foes(u).sort((a, b) => dist(a, tg) - dist(b, tg) || a.key - b.key).slice(0, 4);
        this.emit('fx', { k: 'chain', from: u.key, keys: near.map((x) => x.key) });
        near.forEach((f) => this.deal(u, f, 60, 'magic'));
      }
    });
    if (u.maxMana && this.t >= u.manaLock) u.mana = Math.min(u.maxMana, u.mana + 10 + (this.has(u, 'epee+larme') ? 6 : 0));
  }
  titan(u) { if (u.titan < 25 && this.has(u, 'arc+armure')) { u.titan++; u.adPct += 2; u.ap += 2; } }

  cast(u, tg) {
    u.mana = this.has(u, 'larme+larme') ? 20 : 0;
    u.manaLock = this.t + 1; u.castEnd = this.t + 0.5; u.casts++;
    this.emit('cast', { key: u.key, name: u.def.ability.name });
    if (this.has(u, 'larme+armure')) this.shield(u, u.maxHp * 0.2, 4);
    if (this.has(u, 'arc+ceinture')) u.buffs.push({ as: 50, until: this.t + 5 });
    const n = u.casts;
    const run = (power) => {
      if (!u.alive) return;
      const foes = this.foes(u).filter((f) => f.untarget <= this.t);
      if (!foes.length) return;
      if (!tg.alive || tg.untarget > this.t) tg = foes.sort((a, b) => dist(a, u) - dist(b, u) || a.key - b.key)[0];
      ABILITIES[u.id](this, u, tg, {
        n,
        // l'écho du palier 9 Magicien étourdit aussi moins longtemps
        x: (k) => u.def.ability.v[k][u.star - 1] * (k === 's' || k === 't' ? power : 1),
        p: (k) => (u.def.ability.v[k][u.star - 1] * u.ap * power) / 100,
        hit: (f, dmg) => {
          const crit = u.lv.assassin && this.rng() < u.crit;
          const r = this.deal(u, f, dmg * (crit ? u.critDmg : 1), 'magic', { crit });
          this.onHit(u, f);
          if (this.has(u, 'baguette+ceinture')) this.burn(u, f, 1.2, 5);
          if (u.traits.includes('poison')) this.poison(u, f);
          return r;
        },
      });
    };
    this.after(0.25, () => { if (u.stun <= this.t) run(1); });
    if (u.lv.magicien >= 4) this.after(0.95, () => run(0.3));
  }

  // Ennemi entouré du plus grand nombre de ses alliés
  densest(u, rad) {
    let best = null, bn = -1;
    for (const f of this.foes(u)) {
      if (f.untarget > this.t) continue;
      const n = this.around(f, rad, this.foes(u)).length;
      if (n > bn) { bn = n; best = f; }
    }
    return best;
  }

  checkEnd() {
    const a = this.units.some((u) => u.alive && u.side === 0), b = this.units.some((u) => u.alive && u.side === 1);
    if (a && b && this.t < MAX_TIME) return;
    this.over = true;
    this.winner = a && b ? null : a ? 0 : b ? 1 : null;
  }
  losses(side) { return this.units.filter((u) => !u.alive && u.side === side && !u.summon).length; }
  survivors(side) { return this.units.filter((u) => u.alive && u.side === side && !u.summon).length; }
  /** Calcule tout le combat d'un coup (serveur) */
  run() { while (!this.over) { this.step(); this.events.length = 0; } return this; }
}

// ─────────────────────────────────────────────────────────────
//  CAPACITÉS : une fonction par unité.
//  s = simulation, u = lanceur, tg = cible, a.x('clé') = valeur fixe,
//  a.p('clé') = valeur × puissance magique, a.hit(ennemi, dégâts)
// ─────────────────────────────────────────────────────────────
const byHp = (a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.key - b.key;
const byLife = (a, b) => a.hp - b.hp || a.key - b.key;
const open = (s, u) => s.foes(u).filter((f) => f.untarget <= s.t); // ennemis que l'on peut viser
const nearest = (s, u) => open(s, u).sort((a, b) => dist(a, u) - dist(b, u) || a.key - b.key);
const shot = (s, u, f, dur, col, fn, big) => { s.emit('fx', { k: 'proj', from: u.key, to: f.key, dur, col, big }); s.after(dur, () => { if (f.alive) fn(f); }); };

export const ABILITIES = {
  spore(s, u, tg, a) {
    const d = a.p('d') / 6;
    s.emit('fx', { k: 'cloud', key: u.key, rad: 1, dur: 3 });
    s.heal(u, a.p('h'));
    s.zones.push({ next: s.t, until: s.t + 2.6, tick: () => { if (u.alive) s.around(u, 1, s.foes(u)).forEach((f) => a.hit(f, d)); } });
  },
  eclaireur(s, u, tg, a) {
    const f = s.around(u, u.range, s.foes(u)).filter((x) => x.untarget <= s.t).sort(byHp)[0] || tg;
    s.emit('fx', { k: 'proj', from: u.key, to: f.key, dur: 0.25, col: 'poison', big: 1 });
    s.after(0.25, () => { if (!f.alive) return; s.stun(f, a.x('s')); s.poison(u, f, a.x('p')); a.hit(f, a.p('d')); });
  },
  apprenti(s, u, tg, a) {
    const d = a.p('d');
    s.emit('fx', { k: 'proj', from: u.key, to: tg.key, dur: 0.35, col: 'arcane', big: 1 });
    s.after(0.35, () => a.hit(tg, d));
    u.ap += a.x('b');
  },
  elementaliste(s, u, tg, a) {
    const k = (a.n - 1) % 3, col = ['fire', 'ice', 'arcane'][k];
    s.emit('fx', { k: 'proj', from: u.key, to: tg.key, dur: 0.35, col, big: 1 });
    s.after(0.35, () => {
      if (k === 0) { s.emit('fx', { k: 'burst', r: tg.r, c: tg.c, rad: 1, col }); s.around(tg, 1, s.foes(u)).forEach((f) => a.hit(f, a.p('f'))); }
      else if (k === 1) { if (tg.alive) { s.stun(tg, a.x('s')); s.emit('fx', { k: 'freeze', key: tg.key, dur: a.x('s') }); a.hit(tg, a.p('g')); } }
      else { s.emit('fx', { k: 'burst', r: tg.r, c: tg.c, rad: 0.6, col }); a.hit(tg, a.p('a')); }
    });
  },
  alchimiste(s, u, tg, a) {
    const t = s.densest(u, 1) || tg, p = { r: t.r, c: t.c };
    s.emit('fx', { k: 'lob', from: u.key, r: p.r, c: p.c, dur: 0.45, col: 'poison' });
    s.after(0.45, () => {
      s.emit('fx', { k: 'pool', r: p.r, c: p.c, rad: 1, dur: 4 });
      s.around(p, 1, s.foes(u)).forEach((f) => a.hit(f, a.p('d')));
      s.zones.push({ next: s.t + 0.5, until: s.t + 4.05, tick: () => s.around(p, 1, s.foes(u)).forEach((f) => {
        f.shred = s.t + 0.6; f.shredPct = a.x('r'); a.hit(f, a.p('z') / 2);
      }) });
    });
  },
  croc(s, u, tg, a) {
    const f = s.around(u, 3, s.foes(u)).filter((x) => x.untarget <= s.t).sort((x, y) => x.hp - y.hp || x.key - y.key)[0] || tg;
    if (dist(u, f) > 1) s.blink(u, f.r, f.c);
    u.target = f; s.faceTo(u, f);
    for (let i = 0; i < 3; i++) s.after(0.05 + i * 0.14, () => {
      if (!u.alive || !f.alive) return;
      s.emit('fx', { k: 'slash', key: f.key, n: i, col: 'poison' });
      s.deal(u, f, (s.ad(u) * a.x('p')) / 100, 'phys');
      a.hit(f, a.p('d'));
      if (!f.alive) u.mana = Math.min(u.maxMana, u.mana + a.x('m'));
    });
  },
  illusionniste(s, u, tg, a) {
    const f = s.foes(u).filter((x) => x.untarget <= s.t).sort((x, y) => dist(u, y) - dist(u, x) || x.key - y.key)[0] || tg;
    const old = { r: u.r, c: u.c }, k = a.x('c') / 100;
    s.blink(u, f.r, f.c);
    if (s.free(old.r, old.c) && s.allies(u).filter((x) => x.ghost).length < 3) {
      const g = s.add({ id: u.id, star: u.star, items: [], neutral: u.neutral }, u.side, old, { def: { ...u.def, traits: [], mana: [0, 0] }, ghost: true, hp: u.maxHp * k, ad: s.ad(u) * k });
      s.order.push(g); g.face = u.face;
    }
    u.target = f; s.faceTo(u, f);
    s.after(0.1, () => { if (u.alive && f.alive) { s.emit('fx', { k: 'slash', key: f.key, n: 0, col: 'shadow' }); a.hit(f, a.p('d')); } });
  },
  gardien(s, u, tg, a) {
    s.shield(u, a.p('s'), 4);
    s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 2, col: 'mud' });
    s.around(u, 2, s.foes(u)).forEach((f) => { f.taunt = { by: u, until: s.t + a.x('t') }; a.hit(f, a.p('d')); });
  },
  reine(s, u, tg, a) {
    s.emit('fx', { k: 'proj', from: u.key, to: tg.key, dur: 0.3, col: 'web', big: 1 });
    s.after(0.3, () => { if (tg.alive) { s.stun(tg, a.x('s')); s.emit('fx', { k: 'web', key: tg.key, dur: a.x('s') }); a.hit(tg, a.p('d')); } });
    const n = Math.min(a.x('n'), 6 - s.allies(u).filter((x) => x.summon && !x.ghost).length);
    for (let i = 0; i < n; i++) {
      const p = s.nearestFree(u.side, u.r, u.c, 3);
      if (!p) break;
      const w = s.add({ id: 'araignee', star: 1, items: [], neutral: u.neutral }, u.side, p, { def: SPIDERLING, hp: a.p('h'), ad: a.x('a') });
      s.order.push(w); s.emit('fx', { k: 'burst', r: p.r, c: p.c, rad: 0.5, col: 'poison' });
    }
  },
  conjurateur(s, u, tg, a) {
    s.allies(u).filter((x) => !x.summon && x !== u).sort(byHp).slice(0, 2).concat(u).forEach((x) => s.shield(x, a.p('s'), 4));
    const [x0, y0] = px(u), [x1, y1] = px(tg);
    let dx = x1 - x0, dy = y1 - y0;
    const L = Math.sqrt(dx * dx + dy * dy) || 1; dx /= L; dy /= L;
    s.emit('fx', { k: 'beam', from: u.key, r: u.r, c: u.c, r2: tg.r, c2: tg.c });
    for (const f of s.foes(u)) {
      const [x, y] = px(f), vx = x - x0, vy = y - y0;
      if (vx * dx + vy * dy > 0 && Math.abs(vx * dy - vy * dx) < 0.55) a.hit(f, a.p('d'));
    }
  },
  magus(s, u, tg, a) {
    const hit = [tg]; let cur = tg;
    while (hit.length < a.x('n')) {
      const c = cur;
      const nx = s.foes(u).filter((f) => !hit.includes(f) && f.untarget <= s.t).sort((x, y) => dist(x, c) - dist(y, c) || x.key - y.key)[0];
      if (!nx) break;
      hit.push(nx); cur = nx;
    }
    s.emit('fx', { k: 'chain', from: u.key, keys: hit.map((x) => x.key) });
    let d = a.p('d');
    for (const f of hit) { a.hit(f, d); d *= 0.88; }
  },
  chimere(s, u, tg, a) {
    const [x0, y0] = px(u), [x1, y1] = px(tg);
    const L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) || 1, dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    s.emit('fx', { k: 'breath', key: u.key, to: tg.key, r: u.r, c: u.c, r2: tg.r, c2: tg.c });
    let tot = 0;
    for (const f of s.around(u, 3, s.foes(u))) {
      const [x, y] = px(f), vx = x - x0, vy = y - y0, l = Math.sqrt(vx * vx + vy * vy) || 1;
      if ((vx * dx + vy * dy) / l > 0.7) { s.poison(u, f, a.x('p')); tot += a.hit(f, a.p('d')); }
    }
    s.heal(u, (tot * a.x('h')) / 100);
  },
  sorciere(s, u, tg, a) {
    s.emit('fx', { k: 'lob', from: u.key, r: tg.r, c: tg.c, dur: 0.35, col: 'poison' });
    s.after(0.35, () => {
      s.emit('fx', { k: 'burst', r: tg.r, c: tg.c, rad: 1, col: 'poison' });
      s.around(tg, 1, s.foes(u)).forEach((f) => a.hit(f, a.p('d') + (f.poison ? f.poison.n : 0) * a.p('p')));
      s.allies(u).filter((x) => !x.summon).sort(byHp).slice(0, 2).forEach((x) => s.heal(x, a.p('h')));
    });
  },
  invocateur(s, u, tg, a) {
    const t = s.densest(u, 2) || tg, p = { r: t.r, c: t.c };
    s.emit('fx', { k: 'hole', r: p.r, c: p.c, rad: 2, dur: 1.2 });
    s.after(0.3, () => {
      const list = s.around(p, 2, s.foes(u)).sort((x, y) => dist(x, p) - dist(y, p) || x.key - y.key);
      for (const f of list) {
        if (f.untarget > s.t) continue;
        const d = dist(f, p);
        if (d > 1) {
          const q = sideNeighbors(f.side, f.r, f.c).map(([r, c]) => ({ r, c })).filter((h) => s.free(h.r, h.c) && dist(h, p) < d)[0];
          if (q) { f.move = { r: f.r, c: f.c, t0: s.t, t1: s.t + 0.35 }; f.r = q.r; f.c = q.c; }
        }
        s.stun(f, a.x('s')); a.hit(f, a.p('d'));
      }
    });
  },
  empereur(s, u, tg, a) {
    s.emit('fx', { k: 'reap', key: u.key, rad: 2 });
    const list = s.around(u, 2, s.foes(u));
    for (const f of list) {
      a.hit(f, a.p('d'));
      if (f.alive && f.untarget <= s.t && f.hp < (f.maxHp * a.x('x')) / 100) { s.emit('fx', { k: 'slash', key: f.key, n: 0, col: 'poison' }); s.deal(u, f, f.hp + s.shieldOf(f) + 1, 'true'); }
    }
    s.heal(u, (u.maxHp * a.x('h') * list.length) / 100);
  },
  // ── Nouvelles unités ──
  squelette(s, u, tg, a) { s.emit('fx', { k: 'slash', key: tg.key, n: 0, col: 'bone' }); a.hit(tg, a.p('d')); u.adPct += a.x('b'); },
  chasseur(s, u, tg, a) {
    const [x0, y0] = px(u), [x1, y1] = px(tg), L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) || 1, dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    s.emit('fx', { k: 'beam', from: u.key, r: u.r, c: u.c, r2: tg.r, c2: tg.c });
    for (const f of s.foes(u)) { const [x, y] = px(f), vx = x - x0, vy = y - y0; if (vx * dx + vy * dy > 0 && Math.abs(vx * dy - vy * dx) < 0.55) { s.chill(f, 20, 3); a.hit(f, a.p('d')); } }
  },
  gobelin(s, u, tg, a) {
    const p = { r: tg.r, c: tg.c };
    s.emit('fx', { k: 'lob', from: u.key, ...p, dur: 0.45, col: 'fire' });
    s.after(0.45, () => { s.emit('fx', { k: 'burst', ...p, rad: 1, col: 'fire' }); s.around(p, 1, s.foes(u)).forEach((f) => { a.hit(f, a.p('d')); s.burn(u, f, a.x('b'), 3); }); });
  },
  racine(s, u, tg, a) { s.shield(u, a.p('s'), 4); s.stun(tg, a.x('t')); s.emit('fx', { k: 'web', key: tg.key, dur: a.x('t') }); s.onHit(u, tg); },
  voleur(s, u, tg, a) {
    s.emit('fx', { k: 'slash', key: tg.key, n: 1, col: 'shadow' });
    const m = Math.min(tg.mana, a.x('m')); tg.mana -= m; u.mana = Math.min(u.maxMana, u.mana + m);
    const crit = u.lv.assassin && s.rng() < u.crit;
    s.deal(u, tg, (s.ad(u) * a.x('p') * (crit ? u.critDmg : 1)) / 100, 'phys', { crit }); s.onHit(u, tg);
  },
  milicien(s, u, tg, a) { s.emit('fx', { k: 'slash', key: tg.key, n: 0, col: 'fire' }); a.hit(tg, a.p('d')); u.buffs.push({ as: a.x('a'), until: s.t + 4 }); },
  archere(s, u, tg, a) { for (const f of nearest(s, u).slice(0, a.x('n'))) shot(s, u, f, 0.3, 'leaf', () => { s.deal(u, f, (s.ad(u) * a.x('p')) / 100, 'phys'); s.onHit(u, f); }); },
  chevalier(s, u, tg, a) { s.shield(u, a.p('s'), 4); u.armor += a.x('r'); u.mr += a.x('r'); s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 0.6, col: 'bone' }); },
  lame(s, u, tg, a) { s.emit('fx', { k: 'slash', key: tg.key, n: 2, col: 'ice' }); s.stun(tg, a.x('t')); s.emit('fx', { k: 'freeze', key: tg.key, dur: a.x('t') }); a.hit(tg, a.p('d')); },
  garde(s, u, tg, a) {
    const l = s.around(u, 1, s.foes(u)); s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 1, col: 'shadow' });
    l.forEach((f) => a.hit(f, a.p('d'))); s.heal(u, a.p('h') * l.length);
  },
  golemlave(s, u, tg, a) {
    const p = { r: u.r, c: u.c }; s.emit('fx', { k: 'burst', ...p, rad: 1, col: 'fire' }); s.emit('fx', { k: 'pool', ...p, rad: 1, dur: 3, col: 'fire' });
    s.around(p, 1, s.foes(u)).forEach((f) => a.hit(f, a.p('d')));
    s.zones.push({ next: s.t + 0.5, until: s.t + 3.05, tick: () => s.around(p, 1, s.foes(u)).forEach((f) => a.hit(f, a.p('z') / 2)) });
  },
  ours(s, u, tg, a) { s.emit('fx', { k: 'healwave', r: u.r, c: u.c, rad: 2 }); s.heal(u, a.p('h')); s.around(u, 2, s.allies(u)).forEach((x) => x.buffs.push({ as: a.x('a'), until: s.t + 4 })); },
  liche(s, u, tg, a) {
    const t = s.densest(u, 2) || tg, p = { r: t.r, c: t.c }; s.emit('fx', { k: 'pool', ...p, rad: 2, dur: 3, col: 'ice' });
    s.zones.push({ next: s.t, until: s.t + 2.6, tick: () => s.around(p, 2, s.foes(u)).forEach((f) => { s.chill(f, 25, 1); a.hit(f, a.p('d') / 2); }) });
  },
  fantome(s, u, tg, a) { const f = open(s, u).sort(byLife)[0] || tg; shot(s, u, f, 0.35, 'soul', () => { s.deal(u, f, (s.ad(u) * a.x('p')) / 100, 'true'); s.onHit(u, f); }, 1); },
  drakonide(s, u, tg, a) {
    const f = s.densest(u, 1) || tg; if (dist(u, f) > 1) s.blink(u, f.r, f.c);
    u.target = f; s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 1, col: 'fire' });
    s.around(u, 1, s.foes(u)).forEach((x) => { s.stun(x, a.x('t')); a.hit(x, a.p('d')); });
  },
  paladin(s, u, tg, a) {
    const x = s.allies(u).filter((y) => !y.summon).sort(byHp)[0] || u;
    s.emit('fx', { k: 'angel', key: x.key }); s.emit('fx', { k: 'burst', r: x.r, c: x.c, rad: 1, col: 'sun' });
    s.heal(x, a.p('h')); s.around(x, 1, s.foes(u)).forEach((f) => a.hit(f, a.p('d')));
  },
  panthere(s, u, tg, a) {
    for (let i = 0; i < 2; i++) s.after(i * 0.12, () => { if (tg.alive) s.emit('fx', { k: 'slash', key: tg.key, n: i, col: 'blood' }); });
    u.buffs.push({ as: a.x('a'), until: s.t + 3 });
    s.zones.push({ next: s.t, until: s.t + 2.6, tick: () => { if (tg.alive) a.hit(tg, a.p('d') / 2); } });
  },
  colosse(s, u, tg, a) {
    s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 2, col: 'ice' });
    s.around(u, 2, s.foes(u)).forEach((f) => { s.stun(f, a.x('t')); s.emit('fx', { k: 'freeze', key: f.key, dur: a.x('t') }); a.hit(f, a.p('d')); });
  },
  vouivre(s, u, tg, a) {
    const l = open(s, u);
    for (let i = 0, n = a.x('n'); i < n && l.length; i++) {
      const f = l.splice(Math.floor(s.rng() * l.length), 1)[0];
      s.emit('fx', { k: 'burst', r: f.r, c: f.c, rad: 0.6, col: 'leaf' }); s.stun(f, a.x('t')); s.emit('fx', { k: 'web', key: f.key, dur: a.x('t') }); a.hit(f, a.p('d'));
    }
  },
  sablier(s, u, tg, a) {
    for (let i = 0, n = a.x('n'); i < n; i++) s.after(i * 0.12, () => {
      const l = u.alive ? nearest(s, u).slice(0, 3) : []; if (!l.length) return;
      const f = l[i % l.length]; shot(s, u, f, 0.2, 'sand', () => { s.deal(u, f, (s.ad(u) * a.x('p')) / 100, 'phys'); s.onHit(u, f); });
    });
  },
  vampire(s, u, tg, a) {
    const f = open(s, u).sort(byLife)[0] || tg; if (dist(u, f) > 1) s.blink(u, f.r, f.c);
    u.target = f; s.faceTo(u, f); s.emit('fx', { k: 'slash', key: f.key, n: 0, col: 'blood' }); s.heal(u, (a.hit(f, a.p('d')) * a.x('h')) / 100);
  },
  phenix(s, u, tg, a) {
    s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 2, col: 'fire' });
    s.foes(u).forEach((f) => { s.emit('fx', { k: 'burst', r: f.r, c: f.c, rad: 0.5, col: 'fire' }); a.hit(f, a.p('d')); s.burn(u, f, a.x('b'), 4); });
    s.heal(u, (u.maxHp * a.x('h')) / 100);
  },
  ancien(s, u, tg, a) {
    const t = s.densest(u, 2) || tg, p = { r: t.r, c: t.c }; s.emit('fx', { k: 'lob', from: u.key, ...p, dur: 0.7, col: 'sun' });
    s.after(0.7, () => { s.emit('fx', { k: 'burst', ...p, rad: 2, col: 'sun' }); s.around(p, 2, s.foes(u)).forEach((f) => { s.stun(f, a.x('t')); a.hit(f, a.p('d')); }); });
  },
  faucheuse(s, u, tg, a) {
    s.emit('fx', { k: 'reap', key: u.key, rad: 2 });
    for (const f of open(s, u).sort(byLife).slice(0, a.x('n'))) { s.emit('fx', { k: 'slash', key: f.key, n: 0, col: 'shadow' }); a.hit(f, a.p('d')); if (!f.alive) u.adPct += a.x('b'); }
  },
  // ── Monstres ──
  golem(s, u, tg, a) {
    s.emit('fx', { k: 'burst', r: u.r, c: u.c, rad: 1, col: 'mud' });
    s.around(u, 1, s.foes(u)).forEach((f) => { s.stun(f, a.x('s')); a.hit(f, a.p('d')); });
  },
  dragon(s, u, tg, a) {
    const [x0, y0] = px(u), [x1, y1] = px(tg);
    const L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) || 1, dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    s.emit('fx', { k: 'breath', key: u.key, to: tg.key, r: u.r, c: u.c, r2: tg.r, c2: tg.c, col: 'fire' });
    for (const f of s.around(u, 3, s.foes(u))) {
      const [x, y] = px(f), vx = x - x0, vy = y - y0, l = Math.sqrt(vx * vx + vy * vy) || 1;
      if ((vx * dx + vy * dy) / l > 0.7) a.hit(f, a.p('d'));
    }
  },
  oeil(s, u, tg, a) {
    const [x0, y0] = px(u), [x1, y1] = px(tg);
    const L = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) || 1, dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    s.emit('fx', { k: 'beam', from: u.key, r: u.r, c: u.c, r2: tg.r, c2: tg.c });
    for (const f of s.foes(u)) {
      const [x, y] = px(f), vx = x - x0, vy = y - y0;
      if (vx * dx + vy * dy > 0 && Math.abs(vx * dy - vy * dx) < 0.55) { s.stun(f, a.x('s')); a.hit(f, a.p('d')); }
    }
  },
  archimage(s, u, tg, a) {
    s.emit('fx', { k: 'time', key: u.key, dur: a.x('s') });
    s.foes(u).forEach((f) => { s.stun(f, a.x('s')); a.hit(f, a.p('d')); });
    s.allies(u).forEach((x) => s.heal(x, (x.maxHp * a.x('h')) / 100));
  },
};
