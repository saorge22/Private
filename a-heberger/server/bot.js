// Intelligence des bots : ils passent par les mêmes actions que les joueurs.
import { UNITS, RULES, COMPONENTS, TRAITS, traitsOf, unitTraits } from '../shared/data.js';
import { AUGMENTS } from '../shared/augments.js';

/** Choix d'une optimisation : plutôt de l'économie au début, plutôt du combat ensuite */
export function botAugment(g, p) {
  const score = (id) => { const a = AUGMENTS[id]; return g.random() * 2 + (g.stage < 3 ? (a.now || a.eco ? 0.6 : 0) : a.stat || a.fx || a.now?.full || a.eco?.cap ? 1.2 : 0) + (a.eco?.cap ? 2 : 0); };
  const { opts } = p.choice;
  g.playerAct(p, { t: 'aug', i: [0, 1, 2].sort((a, b) => score(opts[b]) - score(opts[a]))[0] });
}

const GOAL = [0, 2, 5, 6, 8, 9, 9]; // niveau visé par étape
const OFFENSIVE = ['epee', 'arc', 'baguette', 'larme'];

export function botPlan(g, p) {
  const act = (m) => g.playerAct(p, m);
  const all = () => [...p.board, ...p.bench.filter(Boolean)];
  const value = (u) => UNITS[u.id].cost * [1, 2.2, 5][u.star - 1] + (UNITS[u.id].traits.includes(p.pref) ? 3 : 0) + u.items.length;
  const copies = (id) => all().filter((u) => u.id === id).reduce((s, u) => s + 3 ** (u.star - 1), 0);
  const goal = GOAL[Math.min(6, g.stage)];
  const urgent = p.hp < 45;
  const reserve = urgent ? 0 : g.stage < 3 ? 10 : g.stage < 4 ? 20 : 30;

  const shopping = () => {
    const now = traitsOf(p.board);
    p.shop.forEach((id, i) => {
      if (!id) return;
      const n = copies(id), fam = UNITS[id].traits.includes(p.pref) || (UNITS[id].cost >= 3 && UNITS[id].traits.some((t) => now[t].lvl > 0));
      if (n >= 9 || !(fam || n > 0 || all().length < p.level)) return;
      if (!p.bench.includes(null)) {
        const worst = p.bench.filter(Boolean).sort((a, b) => value(a) - value(b))[0];
        if (worst && worst.id !== id && UNITS[id].cost >= UNITS[worst.id].cost) act({ t: 'sell', uid: worst.uid });
      }
      act({ t: 'buy', i });
    });
  };
  shopping();
  while (p.level < goal && p.gold >= RULES.xpCost + (urgent ? 4 : reserve / 2)) act({ t: 'xp' });
  while (p.level < RULES.maxLevel && p.gold > 60) act({ t: 'xp' });
  for (let i = 0; i < 12 && (p.free > 0 || p.gold >= reserve + (g.stage === 1 ? 99 : 6)); i++) { act({ t: 'reroll' }); shopping(); }

  // Terrain : les meilleures unités, une seule de chaque
  // en comptant ce que chacune apporte aux familles de l'équipe
  const best = [], cap = g.cap(p);
  while (best.length < cap) {
    const tr = traitsOf(best);
    const gain = (u) => value(u) + unitTraits(u).reduce((s, t) => s + (TRAITS[t].steps.includes(tr[t].n + 1) ? 3 : 1), 0);
    const u = all().filter((x) => !best.some((y) => y.id === x.id)).sort((a, b) => gain(b) - gain(a))[0];
    if (!u) break;
    best.push(u);
  }
  for (const u of p.board.slice()) if (!best.includes(u)) {
    const i = p.bench.indexOf(null);
    act(i >= 0 ? { t: 'move', uid: u.uid, bench: i } : { t: 'sell', uid: u.uid });
  }
  const cols = [3, 2, 4, 1, 5, 0, 6], taken = new Set();
  for (const u of best) {
    const rows = UNITS[u.id].range === 1 ? [3, 4, 5] : UNITS[u.id].range < 4 ? [4, 5, 3] : [5, 4, 3];
    const order = rows.flatMap((r) => (g.random() < 0.5 ? cols : cols.map((c) => 6 - c)).map((c) => [r, c]));
    const [r, c] = order.find(([y, x]) => !taken.has(y * 7 + x));
    taken.add(r * 7 + c);
    act({ t: 'move', uid: u.uid, r, c });
  }
  // Objets
  for (let i = p.items.length - 1; i >= 0; i--) {
    const it = p.items[i], off = it in COMPONENTS ? OFFENSIVE.includes(it) : !it.includes('armure'), able = (u) => !g.cantTake(u, it);
    if (COMPONENTS[it]?.rare && !best.some((u) => u.items.some((x) => x in COMPONENTS) && able(u))) continue; // garde la spatule pour un composant
    const t = best.filter((u) => able(u) && (UNITS[u.id].role === 'Tank' || UNITS[u.id].range === 1) !== off).sort((a, b) => value(b) - value(a))[0]
      || best.find(able);
    if (t) act({ t: 'equip', i, uid: t.uid });
  }
}
