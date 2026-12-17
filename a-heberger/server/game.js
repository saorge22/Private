// Une partie : salon d'attente, manches, boutique, carrousel, combats, éliminations.
import {
  UNITS, COMPONENTS, COMBOS, RULES, TRAITS, combine, isComponent, itemInfo, unitTraits, xpNeeded, sellValue, streakGold, interestOf,
  traitsOf, monstersFor, roundType, roundsIn,
} from '../shared/data.js';
import { AUGMENTS, AUG_ROUNDS, AUG_ODDS, augSum } from '../shared/augments.js';
import { Sim, DT } from '../shared/sim.js';
import { botPlan, botAugment } from './bot.js';

const COMPS = Object.keys(COMPONENTS).filter((i) => !COMPONENTS[i].rare), RARE = Object.keys(COMPONENTS).filter((i) => COMPONENTS[i].rare);
const FULL = Object.keys(COMBOS).filter((i) => !COMBOS[i].trait && !COMBOS[i].crown), EMBLEMS = Object.keys(COMBOS).filter((i) => COMBOS[i].trait);
const BOT_NAMES = ['Grizou', 'Mandragore', 'Vieux Crapaud', 'Dame Ciguë', 'Pip le Gobelin', 'Maître Orbe', 'Belladone', 'Sire Fiole', 'Luciole', 'Brume'];

export class Game {
  constructor(id, { now = Date.now, random = Math.random, onChange = () => {}, onFights = () => {}, speed = 1, playOut = false } = {}) {
    Object.assign(this, { id, now, random, onChange, onFights, speed, playOut }); // playOut : jouer jusqu'au bout même sans humain (tests)
    this.reset();
  }
  reset(keep = []) {
    this.phase = 'lobby'; this.stage = 0; this.round = 0; this.deadline = 0; this.phaseStart = 0;
    this.players = []; this.fights = []; this.fightsId = 0; this.draft = null; this.uid = 1; this.host = null; this.size = this.size || 8;
    this.pool = {}; this.ranking = [];
    for (const id in UNITS) this.pool[id] = RULES.pool[UNITS[id].cost];
    for (const p of keep) this.join(p);
  }

  // ── Salon ──
  player(id) { return this.players.find((p) => p.id === id); }
  join({ id, name, avatar }) {
    const old = this.player(id);
    if (old) { old.connected = true; old.name = name; old.avatar = avatar; this.onChange(); return old; }
    if (this.phase !== 'lobby' || this.players.length >= RULES.maxPlayers) { this.onChange(); return null; }
    const p = this.newPlayer(id, name, avatar, false);
    this.players.push(p);
    this.host ??= id;
    this.size = Math.max(this.size, this.players.length);
    this.onChange();
    return p;
  }
  leave(id) {
    const p = this.player(id);
    if (!p) return;
    p.connected = false;
    if (this.phase === 'lobby') this.players = this.players.filter((x) => x !== p);
    if (this.host === id) this.host = this.players.find((x) => !x.bot && x.connected)?.id ?? null;
    this.onChange();
  }
  newPlayer(id, name, avatar, bot) {
    return { id, name, avatar, bot, connected: true, hp: RULES.startHp, gold: 3, level: 1, xp: 0, streak: 0,
      board: [], bench: Array(RULES.benchSize).fill(null), shop: [], locked: false, items: [], alive: true, place: 0,
      ready: false, lastOpp: [], note: null, pref: null, botAt: 0,
      augs: [], seen: [], choice: null, free: 0, rounds: 0, saved: false }; // optimisations ; free : relances gratuites
  }
  start() {
    if (this.phase !== 'lobby' || !this.players.length) return;
    const names = BOT_NAMES.slice().sort(() => this.random() - 0.5);
    const fam = Object.keys(TRAITS).filter((t) => TRAITS[t].steps.length > 2).sort(() => this.random() - 0.5); // chaque bot vise une grande famille
    const total = Math.max(2, this.size, this.players.length);
    for (let i = 0; this.players.length < total; i++) {
      const b = this.newPlayer('bot' + i, names[i], null, true);
      b.pref = fam[i % fam.length];
      this.players.push(b);
    }
    this.stage = 1; this.round = 1;
    this.beginRound(true);
  }

  // ── Déroulement ──
  alive() { return this.players.filter((p) => p.alive); }
  setPhase(ph, sec) {
    this.phase = ph; this.phaseStart = this.now();
    this.deadline = this.phaseStart + (sec * 1000) / this.speed;
  }
  tick() {
    const t = this.now();
    if (this.phase === 'draft') this.draftTick(t);
    else if (this.phase === 'plan') {
      let botsDone = true;
      for (const p of this.alive()) if (p.bot && p.botAt) {
        if (t >= p.botAt) { p.botAt = 0; if (p.choice) botAugment(this, p); botPlan(this, p); this.onChange(); } else botsDone = false;
      }
      const humans = this.alive().filter((p) => !p.bot && p.connected);
      if (t >= this.deadline || (botsDone && humans.length && humans.every((p) => p.ready))) this.startCombat();
    } else if (this.phase === 'combat' && t >= this.deadline) this.endCombat();
    else if (this.phase === 'result' && t >= this.deadline) this.nextRound();
  }
  nextRound() {
    if (++this.round > roundsIn(this.stage)) { this.stage++; this.round = 1; }
    this.beginRound(false);
  }
  beginRound(first) {
    this.fights = [];
    const type = roundType(this.stage, this.round);
    const tier = !first && AUG_ROUNDS.includes(this.stage + '-' + this.round) ? this.augTier() : null;
    for (const p of this.alive()) {
      p.ready = false; p.choice = null; p.note = null;
      if (!first) {
        const base = this.stage === 1 ? 2 : this.stage === 2 && this.round < 3 ? 2 + this.round : 5;
        const inc = { base, interest: interestOf(p.gold, 5 + this.aug(p, 'interest')), streak: this.stage > 1 ? streakGold(p.streak) : 0 };
        p.gold += inc.base + inc.interest + inc.streak;
        p.income = inc;
        if (this.stage > 1 || this.round > 2) this.addXp(p, RULES.xpPerRound);
        this.augRound(p);
      }
      this.merge(p);
      if (!p.locked || !p.shop.some(Boolean)) this.roll(p);
      p.locked = false;
      if (tier) this.offerAugments(p, tier);
      if (p.bot) p.botAt = this.now() + (600 + this.random() * 3500) / this.speed;
    }
    if (type === 'draft') this.beginDraft();
    else this.setPhase('plan', (this.stage === 1 ? RULES.firstPlanTime : RULES.planTime) + (tier ? RULES.augTime : 0));
    this.onChange();
  }

  // ── Optimisations ──
  /** Somme d'un effet permanent des optimisations du joueur */
  aug(p, key) { return augSum(p.augs, 'eco', key); }
  augTier() {
    let x = this.random() * 100;
    for (const t in AUG_ODDS) { if (x < AUG_ODDS[t]) return t; x -= AUG_ODDS[t]; }
    return 'or';
  }
  /** Une optimisation du palier, jamais déjà vue par ce joueur */
  drawAugment(p, tier) {
    const id = this.pick(Object.keys(AUGMENTS).filter((i) => AUGMENTS[i].tier === tier && !p.seen.includes(i)));
    p.seen.push(id); return id;
  }
  offerAugments(p, tier) { p.choice = { tier, opts: [0, 1, 2].map(() => this.drawAugment(p, tier)), used: [false, false, false] }; }
  takeAugment(p, i) {
    const id = p.choice?.opts[i];
    if (!id) return;
    p.choice = null; p.augs.push(id);
    const n = AUGMENTS[id].now || {};
    p.gold += n.gold || 0; p.free += n.free || 0;
    if (n.hp) p.hp = Math.min(RULES.startHp, p.hp + n.hp);
    if (n.xp) this.addXp(p, n.xp);
    for (let k = 0; k < (n.comps || 0); k++) p.items.push(this.pick(COMPS));
    for (let k = 0; k < (n.full || 0); k++) p.items.push(this.pick(FULL));
    for (let k = 0; k < (n.rare || 0); k++) p.items.push(this.pick(RARE));
    for (let k = 0; k < (n.emblem || 0); k++) {
      const tr = traitsOf(p.board), top = Object.keys(tr).sort((a, b) => tr[b].n - tr[a].n)[0];
      p.items.push((k === 0 && tr[top].n && EMBLEMS.find((e) => COMBOS[e].trait === top)) || this.pick(EMBLEMS));
    }
    for (const [cost, star] of n.units || []) this.gift(p, this.takeFromPool(cost, p, 3 ** (star - 1)), cost, star);
    if (n.copy) {
      const best = [...p.board, ...p.bench].filter((u) => u && u.star < 3).sort((a, b) => UNITS[b.id].cost * b.star - UNITS[a.id].cost * a.star)[0]?.id;
      for (let k = 0; k < n.copy; k++) if (best && this.pool[best] > 0) { this.pool[best]--; this.gift(p, best, UNITS[best].cost, 1); } else p.gold += 3;
    }
  }
  /** Donne une unité déjà sortie de la réserve ; si le banc est plein, donne sa valeur en or */
  gift(p, id, cost, star) {
    if (id && this.giveUnit(p, id, star)) return;
    if (id) this.pool[id] += 3 ** (star - 1);
    p.gold += cost * 3 ** (star - 1);
  }
  /** Effets de début de manche */
  augRound(p) {
    if (!p.augs.length) return;
    p.rounds++;
    p.free += this.aug(p, 'roundFree');
    p.hp = Math.min(Math.max(p.hp, RULES.startHp), p.hp + this.aug(p, 'roundHp'));
    if (this.aug(p, 'clearMind') && !p.bench.some(Boolean)) this.addXp(p, this.aug(p, 'clearMind'));
    if (this.aug(p, 'pandora')) p.items = p.items.map((i) => (COMPS.includes(i) ? this.pick(COMPS) : i));
    if (this.aug(p, 'forge') && (p.forge = (p.forge || 0) + 1) % this.aug(p, 'forge') === 0) p.items.push(this.pick(COMPS));
  }

  // ── Carrousel ──
  beginDraft() {
    const order = this.alive().sort((a, b) => (this.stage === 1 ? 0 : a.hp - b.hp) || this.random() - 0.5).map((p) => p.id);
    const costs = [[], [1, 1, 2], [1, 2, 3], [2, 3, 3, 4], [3, 4, 4], [3, 4, 5], [4, 5]][Math.min(6, this.stage)];
    const offers = [], shift = Math.floor(this.random() * 6);
    for (let i = 0; i < order.length + 1; i++) {
      const id = this.takeFromPool(this.pick(costs)) || this.takeFromPool(1) || this.takeFromPool(2);
      if (id) offers.push({ id, item: COMPS[(i + shift) % COMPS.length], by: null });
    }
    if (this.stage > 1 && offers.length) this.pick(offers).item = this.pick(RARE); // une spatule ou une poêle à chaque carrousel
    this.draft = { offers, order, released: 0, nextAt: this.now() + 1500 / this.speed, botAt: {} };
    this.setPhase('draft', 1.5 + Math.ceil(order.length / 2) * RULES.draftStep + RULES.draftLast);
  }
  draftTick(t) {
    const d = this.draft;
    if (t >= d.nextAt && d.released < d.order.length) {
      d.released = Math.min(d.order.length, d.released + 2);
      d.nextAt = t + (RULES.draftStep * 1000) / this.speed;
      d.order.slice(0, d.released).forEach((id) => { d.botAt[id] ??= t + (500 + this.random() * 1800) / this.speed; });
      this.onChange();
    }
    const open = () => d.offers.map((o, i) => i).filter((i) => !d.offers[i].by);
    const pickFor = (id) => {
      const p = this.player(id);
      const good = open().sort((a, b) => this.offerScore(p, d.offers[b]) - this.offerScore(p, d.offers[a]));
      if (good.length) this.draftPick(id, good[0], true);
    };
    for (const id of d.order.slice(0, d.released)) {
      const p = this.player(id);
      if (!d.offers.some((o) => o.by === id) && (p.bot || !p.connected) && t >= d.botAt[id]) pickFor(id);
    }
    const left = d.order.filter((id) => !d.offers.some((o) => o.by === id));
    if (t >= this.deadline) left.forEach(pickFor);
    if (t >= this.deadline || !left.length) {
      d.offers.filter((o) => !o.by).forEach((o) => { this.pool[o.id]++; });
      this.draft = null;
      this.nextRound();
    }
  }
  offerScore(p, o) { return UNITS[o.id].cost + (p.pref && UNITS[o.id].traits.includes(p.pref) ? 2 : 0); }
  draftPick(id, i, force) {
    const d = this.draft, p = this.player(id);
    if (this.phase !== 'draft' || !p?.alive || !d.offers[i] || d.offers[i].by) return;
    const pos = d.order.indexOf(id);
    if (pos < 0 || (!force && pos >= d.released) || d.offers.some((o) => o.by === id)) return;
    const o = d.offers[i];
    o.by = id;
    if (!this.giveUnit(p, o.id)) { p.gold += UNITS[o.id].cost; this.pool[o.id]++; }
    this.giveItem(p, o.item);
    this.onChange();
  }

  // ── Combat ──
  startCombat() {
    for (const p of this.alive()) { if (p.choice) this.takeAugment(p, Math.floor(this.random() * 3)); this.autoFill(p); p.ready = false; } // pas choisi à temps : au hasard
    const al = this.alive(), type = roundType(this.stage, this.round);
    const snap = (p) => p.board.map(({ uid, id, star, r, c, items }) => ({ uid, id, star, r, c, items: items.slice() }));
    this.fights = [];
    const add = (a, b, ghost, ub) => this.fights.push({ a: a.id, b: b?.id ?? null, ghost, seed: Math.floor(this.random() * 2 ** 31), ua: snap(a), ub, aa: a.augs.slice(), ab: b ? b.augs.slice() : [] });
    if (type === 'pve') {
      const m = monstersFor(this.stage, this.round);
      const k = this.stage > 6 ? 1 + (this.stage - 6) * 0.4 : 1;
      al.forEach((p) => add(p, null, false, m.units.map((u) => ({ ...u, hpMul: u.hpMul * k, adMul: u.adMul * k }))));
    } else {
      for (const [a, b, ghost] of this.pairs(al)) add(a, b, ghost, snap(b));
    }
    let longest = 3;
    for (const f of this.fights) {
      const s = new Sim({ seed: f.seed, a: f.ua, b: f.ub, aa: f.aa, ab: f.ab }).run();
      f.res = { winner: s.winner, left: [s.survivors(0), s.survivors(1)], killed: [s.losses(1), s.losses(0)], dur: s.t };
      if (this.fights.length === 1 || [f.a, f.ghost ? null : f.b].some((id) => id && !this.player(id).bot)) longest = Math.max(longest, s.t);
    }
    this.fightsId++;
    this.setPhase('combat', longest + 2);
    this.onFights(); this.onChange();
  }
  pairs(al) {
    // Plusieurs tirages : on garde celui qui évite le mieux les revanches
    let best = null, bs = Infinity;
    for (let n = 0; n < 30; n++) {
      const l = al.slice();
      for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
      let s = 0; const out = [];
      for (let i = 0; i + 1 < l.length; i += 2) { out.push([l[i], l[i + 1], false]); s += this.rematch(l[i], l[i + 1]) + this.rematch(l[i + 1], l[i]); }
      if (l.length % 2 && l.length > 1) { const a = l[l.length - 1], b = l[Math.floor(this.random() * (l.length - 1))]; out.push([a, b, true]); s += this.rematch(a, b); }
      if (s < bs) { bs = s; best = out; }
    }
    for (const [a, b, g] of best) { a.lastOpp.unshift(b.id); if (!g) b.lastOpp.unshift(a.id); }
    return best;
  }
  rematch(a, b) { const i = a.lastOpp.indexOf(b.id); return i < 0 ? 0 : i === 0 ? 10 : i < 3 ? 3 : 1; }

  endCombat() {
    const before = new Map(this.players.map((p) => [p.id, p.hp]));
    const pve = roundType(this.stage, this.round) === 'pve';
    const m = pve ? monstersFor(this.stage, this.round) : null;
    // Même nombre d'objets pour tous les joueurs (les objets, eux, sont tirés pour chacun) ; rien en duel
    let found = 0;
    if (pve) { for (let i = 0; i < m.drops; i++) if (this.random() < m.chance) found++; found = Math.max(m.min, found); }
    const base = RULES.stageDamage[Math.min(this.stage, RULES.stageDamage.length - 1)];
    const settle = (p, won, foesLeft, kills) => {
      const dmg = won ? 0 : pve ? (this.stage === 1 ? 0 : foesLeft) : base + foesLeft;
      p.hp = Math.max(0, p.hp - dmg);
      if (!p.hp && this.aug(p, 'secondLife') && !p.saved) { p.saved = true; p.hp = this.aug(p, 'secondLife'); }
      p.note = { won, dmg };
      if (pve) {
        const n = won ? found : Math.floor(found / 2);
        p.note.items = [];
        for (let i = 0; i < n; i++) { const it = this.stage > 1 && this.random() < RULES.rareChance ? this.pick(RARE) : this.pick(COMPS); if (this.giveItem(p, it)) p.note.items.push(it); }
        p.note.gold = won ? m.gold + (m.drops - found) * 2 : 0;
        p.gold += p.note.gold;
      } else {
        if (won) { p.gold += 1; p.note.gold = 1; }
        p.streak = won ? Math.max(1, p.streak + 1) : Math.min(-1, p.streak - 1);
      }
      let extra = !pve && !won ? this.aug(p, 'lossGold') : 0;
      const rate = this.aug(p, 'killGold');
      if (rate) for (let i = 0; i < kills; i++) if (this.random() < rate) extra++;
      if (extra) { p.gold += extra; p.note.gold = (p.note.gold || 0) + extra; }
    };
    for (const f of this.fights) {
      settle(this.player(f.a), f.res.winner === 0, f.res.left[1], f.res.killed[0]);
      if (f.b && !f.ghost) settle(this.player(f.b), f.res.winner === 1, f.res.left[0], f.res.killed[1]);
    }
    const dead = this.alive().filter((p) => p.hp <= 0).sort((a, b) => before.get(a.id) - before.get(b.id));
    // Le meilleur des derniers éliminés ensemble est déclaré vainqueur
    let n = this.alive().length;
    for (const p of dead) this.eliminate(p, n--);
    const rest = this.alive();
    if (rest.length <= 1 || (!this.playOut && !rest.some((p) => !p.bot))) {
      rest.sort((a, b) => a.hp - b.hp).forEach((p) => { p.place = n--; });
      this.setPhase('end', 1e9);
    } else this.setPhase('result', RULES.resultTime);
    this.onChange();
  }
  eliminate(p, place) {
    p.alive = false; p.place = place; p.choice = null;
    for (const u of [...p.board, ...p.bench]) if (u) this.pool[u.id] += 3 ** (u.star - 1);
    p.shop.forEach((id) => { if (id) this.pool[id]++; });
    p.last = p.board; p.shop = []; p.bench.fill(null); p.board = [];
  }

  // ── Réserve et boutique ──
  pick(l) { return l[Math.floor(this.random() * l.length)]; }
  /** Le joueur a déjà cette unité en 3 étoiles */
  maxed(p, id) { return [...p.board, ...p.bench].some((u) => u?.id === id && u.star === 3); }
  /** Tire une unité dans la réserve commune. p : joueur dont on écarte les unités déjà 3 étoiles ; n : exemplaires retirés */
  takeFromPool(cost, p = null, take = 1) {
    const ids = Object.keys(UNITS).filter((id) => UNITS[id].cost === cost && this.pool[id] >= take && !(p && this.maxed(p, id)));
    let n = ids.reduce((s, id) => s + this.pool[id], 0);
    if (n <= 0) return null;
    n = Math.floor(this.random() * n);
    for (const id of ids) { n -= this.pool[id]; if (n < 0) { this.pool[id] -= take; return id; } }
    return null;
  }
  roll(p) {
    p.shop.forEach((id) => { if (id) this.pool[id]++; });
    p.shop = Array.from({ length: RULES.shopSize }, () => this.shopUnit(p));
  }
  shopUnit(p) {
    let x = this.random() * 100, cost = 1;
    for (const [i, o] of RULES.odds[p.level].entries()) { if (x < o) { cost = i + 1; break; } x -= o; }
    for (let c = cost; c > 0; c--) { const id = this.takeFromPool(c, p); if (id) return id; }
    return null;
  }
  addXp(p, n) {
    if (p.level >= RULES.maxLevel) return;
    p.xp += n;
    while (p.level < RULES.maxLevel && p.xp >= xpNeeded(p.level)) { p.xp -= xpNeeded(p.level); p.level++; }
    if (p.level >= RULES.maxLevel) p.xp = 0;
  }
  giveUnit(p, id, star = 1) {
    const u = { uid: this.uid++, id, star, items: [], r: null, c: null };
    const i = p.bench.indexOf(null);
    if (i >= 0) p.bench[i] = u;
    else {
      // Banc plein : autorisé seulement si l'achat complète un trio
      if (this.mergeable(p).filter((x) => x.id === id && x.star === star).length < 2 || star === 3) return false;
      p.bench.push(u);
    }
    this.merge(p);
    return true;
  }
  giveItem(p, it) { if (p.items.length >= RULES.itemMax) return false; p.items.push(it); return true; }
  mergeable(p) { return [...(this.phase === 'combat' ? [] : p.board), ...p.bench.filter(Boolean)]; }
  merge(p) {
    for (let again = true; again;) {
      again = false;
      const groups = {};
      for (const u of this.mergeable(p)) if (u.star < 3) (groups[u.id + u.star] ??= []).push(u);
      for (const g of Object.values(groups)) if (g.length >= 3) {
        const [keep, ...rest] = g.slice(0, 3);
        for (const u of rest) { for (const it of u.items) this.addItemTo(p, keep, it); this.removeUnit(p, u); }
        keep.star++; p.merged = { uid: keep.uid, n: (p.merged?.n || 0) + 1 };
        // 3 étoiles atteintes : les exemplaires encore en boutique sont remplacés
        if (keep.star === 3) p.shop = p.shop.map((id) => { if (id !== keep.id) return id; this.pool[id]++; return this.shopUnit(p); });
        again = true; break;
      }
    }
    p.bench.length = RULES.benchSize;
    for (let i = 0; i < RULES.benchSize; i++) p.bench[i] ??= null;
  }
  /** Message d'erreur si l'unité ne peut pas porter cet objet */
  cantTake(u, it) {
    const k = isComponent(it) ? u.items.findIndex(isComponent) : -1, made = k >= 0 ? combine(u.items[k], it) : it, t = itemInfo(made).trait;
    if (k < 0 && u.items.length >= 3) return '3 objets maximum par unité';
    if (t && unitTraits(u).includes(t)) return `${UNITS[u.id].name} a déjà la famille ${TRAITS[t].name}`;
  }
  addItemTo(p, u, it) {
    if (this.cantTake(u, it)) { p.items.push(it); return false; }
    const k = isComponent(it) ? u.items.findIndex(isComponent) : -1;
    if (k >= 0) u.items[k] = combine(u.items[k], it); else u.items.push(it);
    return true;
  }
  /** Nombre d'unités autorisées sur le terrain : niveau + couronnes possédées */
  cap(p) {
    const own = [...p.items, ...[...p.board, ...p.bench].flatMap((u) => u?.items || [])];
    return p.level + own.filter((i) => COMBOS[i]?.crown).length + this.aug(p, 'cap');
  }
  removeUnit(p, u) {
    const i = p.bench.indexOf(u);
    if (i >= 0) p.bench[i] = null; else p.board = p.board.filter((x) => x !== u);
  }
  find(p, uid) { return p.board.find((u) => u.uid === uid) || p.bench.find((u) => u?.uid === uid); }

  // ── Actions des joueurs : renvoient un message d'erreur, ou rien si tout va bien ──
  act(id, m) {
    const p = this.player(id);
    if (m.t === 'start') { if (id === this.host) this.start(); return; }
    if (m.t === 'size') { if (id === this.host && this.phase === 'lobby') { this.size = Math.max(this.players.length, 2, Math.min(8, m.n | 0)); this.onChange(); } return; }
    if (m.t === 'again') {
      if (this.phase !== 'end' || !p) return;
      this.reset(this.players.filter((x) => !x.bot && x.connected)); this.onChange(); return;
    }
    if (!p?.alive || ['lobby', 'end'].includes(this.phase)) return;
    const err = this.playerAct(p, m);
    this.onChange();
    return err;
  }
  playerAct(p, m) {
    const fighting = this.phase === 'combat';
    const onBoard = (u) => p.board.includes(u);
    switch (m.t) {
      case 'pick': this.draftPick(p.id, m.i | 0); return;
      case 'ready': if (p.choice) return 'Choisis d’abord une optimisation'; if (this.phase === 'plan') p.ready = !p.ready; return;
      case 'lock': p.locked = !p.locked; return;
      case 'reroll':
        if (p.free > 0) p.free--;
        else if (p.gold < RULES.reroll) return "Pas assez d'or";
        else p.gold -= RULES.reroll;
        if (this.aug(p, 'ticket') && this.random() < this.aug(p, 'ticket')) p.free++;
        this.roll(p); return;
      case 'aug': if (p.choice && [0, 1, 2].includes(m.i)) this.takeAugment(p, m.i); return;
      case 'augroll': // une relance par emplacement
        if (!p.choice || ![0, 1, 2].includes(m.i) || p.choice.used[m.i]) return;
        p.choice.used[m.i] = true; p.choice.opts[m.i] = this.drawAugment(p, p.choice.tier); return;
      case 'xp':
        if (p.level >= RULES.maxLevel) return 'Niveau maximum atteint';
        if (p.gold < RULES.xpCost) return "Pas assez d'or";
        p.gold -= RULES.xpCost; this.addXp(p, RULES.xpGain + this.aug(p, 'xpBuy')); return;
      case 'buy': {
        const id = p.shop[m.i | 0];
        if (!id) return;
        if (p.gold < UNITS[id].cost) return "Pas assez d'or";
        p.shop[m.i | 0] = null; // vidé avant : une fusion en 3 étoiles peut renouveler la boutique
        if (!this.giveUnit(p, id)) { p.shop[m.i | 0] = id; return 'Banc plein'; }
        p.gold -= UNITS[id].cost; return;
      }
      case 'sell': {
        const u = this.find(p, m.uid);
        if (!u) return;
        if (fighting && onBoard(u)) return 'Impossible pendant le combat';
        p.gold += sellValue(u); this.pool[u.id] += 3 ** (u.star - 1);
        p.items.push(...u.items);
        this.removeUnit(p, u); return;
      }
      case 'move': {
        const u = this.find(p, m.uid);
        if (!u) return;
        const toBench = Number.isInteger(m.bench) && m.bench >= 0 && m.bench < RULES.benchSize;
        const toBoard = !toBench && Number.isInteger(m.r) && Number.isInteger(m.c) && m.r >= 3 && m.r <= 5 && m.c >= 0 && m.c < 7;
        if (!toBench && !toBoard) return;
        if (fighting && (onBoard(u) || toBoard)) return 'Impossible pendant le combat';
        const other = toBench ? p.bench[m.bench] : p.board.find((x) => x.r === m.r && x.c === m.c);
        if (other === u) return;
        const from = onBoard(u) ? { r: u.r, c: u.c } : { bench: p.bench.indexOf(u) };
        if (toBoard && from.bench !== undefined && !other && p.board.length >= this.cap(p)) return `Niveau ${p.level} : ${this.cap(p)} unité${this.cap(p) > 1 ? 's' : ''} max sur le terrain`;
        this.removeUnit(p, u); if (other) this.removeUnit(p, other);
        const put = (x, where) => {
          if (where.bench !== undefined) { x.r = x.c = null; p.bench[where.bench] = x; } else { x.r = where.r; x.c = where.c; p.board.push(x); }
        };
        put(u, toBench ? { bench: m.bench } : { r: m.r, c: m.c });
        if (other) put(other, from);
        return;
      }
      case 'equip': {
        const u = this.find(p, m.uid), it = p.items[m.i | 0];
        if (!u || !it) return;
        if (fighting && onBoard(u)) return 'Impossible pendant le combat';
        const no = this.cantTake(u, it); if (no) return no;
        p.items.splice(m.i | 0, 1); this.addItemTo(p, u, it); return;
      }
    }
  }
  /** Place automatiquement les meilleures unités du banc s'il reste de la place */
  autoFill(p) {
    const free = p.bench.filter(Boolean).sort((a, b) => UNITS[b.id].cost * b.star - UNITS[a.id].cost * a.star);
    while (p.board.length < this.cap(p) && free.length) {
      const u = free.shift(), row = UNITS[u.id].range > 1 ? [5, 4, 3] : [3, 4, 5];
      const spot = row.flatMap((r) => [3, 2, 4, 1, 5, 0, 6].map((c) => ({ r, c }))).find((s) => !p.board.some((x) => x.r === s.r && x.c === s.c));
      this.removeUnit(p, u); Object.assign(u, spot); p.board.push(u);
    }
  }

  // ── Ce que voit un joueur ──
  view(id) {
    const t = this.now(), me = this.player(id);
    return {
      t: 'state', room: this.id, you: id, phase: this.phase, stage: this.stage, round: this.round, host: this.host, size: this.size,
      type: this.stage ? roundType(this.stage, this.round) : null, fightsId: this.fightsId,
      left: this.phase === 'end' ? 0 : Math.max(0, this.deadline - t), total: this.deadline - this.phaseStart,
      players: this.players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, bot: p.bot, connected: p.connected, hp: p.hp, level: p.level, cap: this.cap(p),
        streak: p.streak, chests: interestOf(p.gold), alive: p.alive, place: p.place, ready: p.ready, note: ['result', 'end'].includes(this.phase) ? p.note : null,
        board: p.board, bench: p.bench, augs: p.augs, last: this.phase === 'end' ? p.last : undefined, traits: traitsOf(p.board) })),
      draft: this.draft && { offers: this.draft.offers, order: this.draft.order, released: this.draft.released, next: Math.max(0, this.draft.nextAt - t) },
      me: me && { gold: me.gold, xp: me.xp, xpNext: xpNeeded(me.level), shop: me.shop, locked: me.locked, items: me.items, income: me.income, merged: me.merged,
        free: me.free, choice: me.choice, interestMax: 5 + this.aug(me, 'interest'), xpGain: RULES.xpGain + this.aug(me, 'xpBuy') },
    };
  }
  fightsView() {
    return { t: 'fights', id: this.fightsId, elapsed: (this.now() - this.phaseStart) * this.speed,
      fights: this.fights.map(({ a, b, ghost, seed, ua, ub, aa, ab }) => ({ a, b, ghost, seed, ua, ub, aa, ab })) };
  }
}
export { DT };
