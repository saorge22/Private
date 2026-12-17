// ─────────────────────────────────────────────────────────────
//  OPTIMISATIONS : 22 argent, 22 or, 22 prismatiques.
//  A(nom, icône, texte, effets). Effets possibles :
//   stat  : bonus des unités en combat ; when = seulement certaines unités
//           (front : 1re ligne, back : dernière ligne, melee : portée 1, cheap : 1 ou 2 pièces)
//   fx    : effet d'équipe en combat (voir shared/sim.js)
//   now   : gain immédiat        eco : effet permanent hors combat (voir server/game.js)
// ─────────────────────────────────────────────────────────────
export const TIERS = {
  argent: { name: 'Argent', color: '#c9d6e2' },
  or: { name: 'Or', color: '#ffce5c' },
  prismatique: { name: 'Prismatique', color: '#e7a8ff' },
};
// Manches où l'on choisit une optimisation (au début de la préparation), comme dans TFT
export const AUG_ROUNDS = ['2-1', '3-2', '4-2'];
// Chances (%) du palier de chaque choix ; le palier est le même pour tous les joueurs
export const AUG_ODDS = { argent: 35, or: 45, prismatique: 20 };

const A = (name, icon, txt, o) => ({ name, icon, txt, ...o });
const LIST = {
  argent: {
    bourse: A('Bourse bien garnie', 'gold', 'Gagne 12 or.', { now: { gold: 12 } }),
    lecon: A('Leçon particulière', 'book', 'Gagne 10 XP.', { now: { xp: 10 } }),
    des: A('Poignée de dés', 'dice', 'Gagne 8 relances de boutique gratuites.', { now: { free: 8 } }),
    atout: A('Atout de fer', 'anvil', 'Gagne 1 composant au hasard et 5 or.', { now: { comps: 1, gold: 5 } }),
    sac: A('Petit sac à objets', 'bag', 'Gagne 1 objet complet au hasard.', { now: { full: 1 } }),
    recrues: A('Jeunes recrues', 'units', 'Gagne 2 unités à 1 pièce, déjà 2 étoiles.', { now: { units: [[1, 2], [1, 2]] } }),
    duo: A('Duo d’aventuriers', 'units', 'Gagne 2 unités à 3 pièces.', { now: { units: [[3, 1], [3, 1]] } }),
    pandore: A('Boîte de Pandore', 'bag', 'Gagne 1 composant. À chaque manche, les composants de ta réserve changent au hasard (sauf spatules et poêles).', { now: { comps: 1 }, eco: { pandora: 1 } }),
    festin: A('Grand festin', 'heart', 'Tu récupères 15 PV de joueur, et gagnes 6 or.', { now: { hp: 15, gold: 6 } }),
    consolation: A('Lot de consolation', 'gold', 'Gagne 2 or après chaque duel perdu.', { eco: { lossGold: 2 } }),
    butin: A('Butin de guerre I', 'skull', 'Chaque unité ennemie vaincue a 20 % de chances de donner 1 or.', { eco: { killGold: 0.2 } }),
    celerite: A('Célérité I', 'speed', 'Tes unités gagnent 10 % de vitesse d’attaque.', { stat: { as: 10 } }),
    vitalite: A('Vitalité I', 'heart', 'Tes unités gagnent 90 PV.', { stat: { hp: 90 } }),
    vigueur: A('Vigueur I', 'sword', 'Tes unités gagnent 10 % d’attaque et 10 de puissance.', { stat: { ad: 10, ap: 10 } }),
    peau: A('Peau de pierre I', 'shield', 'Tes unités gagnent 12 d’armure et de résistance magique.', { stat: { armor: 12, mr: 12 } }),
    premiere: A('Première ligne', 'shield', 'Tes unités placées sur la rangée de devant gagnent 150 PV et 15 d’armure.', { when: 'front', stat: { hp: 150, armor: 15 } }),
    arriere: A('Tireurs embusqués', 'target', 'Tes unités placées sur la rangée du fond gagnent 14 % de dégâts.', { when: 'back', stat: { dmg: 14 } }),
    crocs: A('Crocs I', 'fang', 'Tes unités se soignent de 8 % des dégâts qu’elles infligent.', { stat: { vamp: 8 } }),
    reserve: A('Réserve de mana I', 'mana', 'Tes unités commencent le combat avec 15 mana de plus.', { stat: { mana: 15 } }),
    lynx: A('Œil de lynx', 'target', 'Les attaques de tes unités ont 15 % de chances de critique en plus.', { stat: { crit: 15 } }),
    egide: A('Égide d’ouverture', 'shield', 'Au début du combat, tes unités gagnent un bouclier de 170 PV pendant 8 s.', { fx: { openShield: 170 } }),
    plumes: A('Poids plumes', 'speed', 'Tes unités à 1 ou 2 pièces gagnent 18 % de vitesse d’attaque et 60 PV.', { when: 'cheap', stat: { as: 18, hp: 60 } }),
  },
  or: {
    coffre: A('Coffre royal', 'gold', 'Gagne 24 or.', { now: { gold: 24 } }),
    vif: A('Esprit vif', 'book', 'Gagne 6 XP. Si ton banc est vide au début d’une manche, gagne 3 XP.', { now: { xp: 6 }, eco: { clearMind: 3 } }),
    joueur: A('Joueur invétéré', 'dice', 'Gagne 1 relance de boutique gratuite à chaque manche, et 3 tout de suite.', { now: { free: 3 }, eco: { roundFree: 1 } }),
    grandsac: A('Grand sac à objets', 'bag', 'Gagne 3 composants au hasard et 3 or.', { now: { comps: 3, gold: 3 } }),
    artisan: A('Coffre d’artisan', 'anvil', 'Gagne 1 objet complet au hasard et 10 or.', { now: { full: 1, gold: 10 } }),
    elite: A('Renforts d’élite', 'units', 'Gagne 1 unité à 3 pièces déjà 2 étoiles, et 1 unité à 4 pièces.', { now: { units: [[3, 2], [4, 1]] } }),
    coeur: A('Cœur de famille', 'star', 'Gagne 1 emblème (de ta famille principale si possible) et 1 composant.', { now: { emblem: 1, comps: 1 } }),
    couvert: A('Couvert du chef', 'bag', 'Gagne 1 spatule ou poêle, 1 composant et 4 or.', { now: { rare: 1, comps: 1, gold: 4 } }),
    metabolisme: A('Métabolisme', 'heart', 'Tu récupères 2 PV de joueur à chaque manche, et gagnes 8 or.', { now: { gold: 8 }, eco: { roundHp: 2 } }),
    riche: A('Riche en devenir', 'gold', 'Gagne 12 or. Tes intérêts peuvent monter jusqu’à 7 or par manche au lieu de 5.', { now: { gold: 12 }, eco: { interest: 2 } }),
    butin2: A('Butin de guerre II', 'skull', 'Chaque unité ennemie vaincue a 40 % de chances de donner 1 or.', { eco: { killGold: 0.4 } }),
    celerite2: A('Célérité II', 'speed', 'Tes unités gagnent 18 % de vitesse d’attaque.', { stat: { as: 18 } }),
    vitalite2: A('Vitalité II', 'heart', 'Tes unités gagnent 180 PV.', { stat: { hp: 180 } }),
    vigueur2: A('Vigueur II', 'sword', 'Tes unités gagnent 18 % d’attaque et 18 de puissance.', { stat: { ad: 18, ap: 18 } }),
    peau2: A('Peau de pierre II', 'shield', 'Tes unités gagnent 24 d’armure et de résistance magique.', { stat: { armor: 24, mr: 24 } }),
    crocs2: A('Crocs II', 'fang', 'Tes unités se soignent de 15 % des dégâts qu’elles infligent.', { stat: { vamp: 15 } }),
    source: A('Source de mana', 'mana', 'Tes unités gagnent 3 mana par seconde.', { fx: { manaTick: 3 } }),
    geants: A('Carrure de géant', 'fist', 'Tes unités de mêlée gagnent 20 % de PV max.', { when: 'melee', stat: { hpPct: 20 } }),
    cercle: A('Cercle de guérison', 'leaf', 'Tes unités récupèrent 1,5 % de leurs PV max par seconde.', { fx: { regen: 1.5 } }),
    solitaire: A('Cavalier seul', 'star', 'Ta dernière unité en vie récupère 60 % de ses PV, gagne 120 % de vitesse d’attaque et subit 50 % de dégâts en moins.', { fx: { lastStand: 1 } }),
    volonte: A('Dernière volonté', 'boom', 'Quand une de tes unités meurt, elle explose : 18 % de ses PV max en dégâts magiques aux ennemis adjacents.', { fx: { boom: 18 } }),
    bourreau: A('Bourreau', 'axe', 'Tes unités achèvent aussitôt les ennemis qu’elles font passer sous 10 % de PV.', { fx: { execute: 10 } }),
  },
  prismatique: {
    pactole: A('Pactole', 'gold', 'Gagne 45 or.', { now: { gold: 45 } }),
    ascension: A('Ascension', 'book', 'Gagne 12 XP. Acheter de l’XP en donne 3 de plus.', { now: { xp: 12 }, eco: { xpBuy: 3 } }),
    recrue: A('Place d’honneur', 'units', 'Tu peux placer 1 unité de plus sur le terrain.', { eco: { cap: 1 } }),
    archives: A('Archives anciennes', 'star', 'Gagne 2 emblèmes (le premier de ta famille principale si possible) et 2 composants.', { now: { emblem: 2, comps: 2 } }),
    arsenal: A('Arsenal légendaire', 'anvil', 'Gagne 3 objets complets au hasard.', { now: { full: 3 } }),
    forge: A('Forge vivante', 'anvil', 'Gagne 1 objet complet tout de suite, puis 1 composant toutes les 3 manches.', { now: { full: 1 }, eco: { forge: 3 } }),
    legendes: A('Appel des légendes', 'units', 'Gagne 2 unités légendaires (5 pièces) et 6 or.', { now: { units: [[5, 1], [5, 1]], gold: 6 } }),
    ticket: A('Ticket d’or', 'dice', 'Chaque relance de boutique a 45 % de chances d’être remboursée par une relance gratuite. Gagne 5 relances gratuites.', { now: { free: 5 }, eco: { ticket: 0.45 } }),
    miroir: A('Miroir magique', 'mirror', 'Gagne 2 copies (1 étoile) de ta meilleure unité, et 10 or.', { now: { copy: 2, gold: 10 } }),
    banquier: A('Fonds royal', 'gold', 'Gagne 22 or. Tes intérêts peuvent monter jusqu’à 10 or par manche au lieu de 5.', { now: { gold: 22 }, eco: { interest: 5 } }),
    seconde: A('Seconde vie', 'phoenix', 'La première fois que tu devrais être éliminé, tu restes en jeu avec 30 PV. Gagne 10 or.', { now: { gold: 10 }, eco: { secondLife: 30 } }),
    celerite3: A('Célérité III', 'speed', 'Tes unités gagnent 30 % de vitesse d’attaque.', { stat: { as: 30 } }),
    vitalite3: A('Vitalité III', 'heart', 'Tes unités gagnent 320 PV.', { stat: { hp: 320 } }),
    vigueur3: A('Vigueur III', 'sword', 'Tes unités gagnent 32 % d’attaque et 32 de puissance.', { stat: { ad: 32, ap: 32 } }),
    peau3: A('Peau de pierre III', 'shield', 'Tes unités gagnent 42 d’armure et de résistance magique.', { stat: { armor: 42, mr: 42 } }),
    crocs3: A('Soif éternelle', 'fang', 'Tes unités se soignent de 20 % des dégâts qu’elles infligent, et gagnent 12 % de dégâts.', { stat: { vamp: 20, dmg: 12 } }),
    necromancie: A('Nécromancie', 'skull', 'À chaque combat, tes 2 premières unités vaincues se relèvent avec 45 % de leurs PV max.', { fx: { revive: 2 } }),
    tempete: A('Tempête d’arcanes', 'bolt', 'Toutes les 4 s, la foudre frappe tous les ennemis : 12 % de leurs PV max en dégâts magiques.', { fx: { storm: 12 } }),
    diamant: A('Armure de diamant', 'gem', 'Tes unités subissent 20 % de dégâts en moins.', { stat: { reduce: 20 } }),
    montee: A('Montée en puissance', 'speed', 'Chaque seconde de combat, tes unités gagnent 4 % d’attaque et 4 de puissance.', { fx: { ramp: 4 } }),
    union: A('Union sacrée', 'star', 'Pour chaque famille active, tes unités gagnent 30 PV et 4 % de dégâts.', { fx: { perTrait: 1 } }),
    verre: A('Canon de verre', 'boom', 'Tes unités infligent 55 % de dégâts en plus, mais commencent le combat à 85 % de leurs PV.', { stat: { dmg: 55 }, fx: { glass: 85 } }),
  },
};
export const AUGMENTS = {};
for (const tier in LIST) for (const id in LIST[tier]) AUGMENTS[id] = { id, tier, ...LIST[tier][id] };
export const augImg = (id) => `/img/gen/aug-${id}.svg`;

/** Somme d'un effet (stat, fx, eco…) sur une liste d'optimisations */
export const augSum = (ids, kind, key) => (ids || []).reduce((s, id) => s + (AUGMENTS[id]?.[kind]?.[key] || 0), 0);

/** Bonus de combat d'une unité. row : rangée du joueur (3 devant, 5 au fond) ; families : familles actives de l'équipe */
export function augStats(ids, def, row, families) {
  const out = { hp: 0, hpPct: 0, ad: 0, ap: 0, as: 0, armor: 0, mr: 0, mana: 0, crit: 0, vamp: 0, dmg: 0, reduce: 0 };
  for (const id of ids || []) {
    const a = AUGMENTS[id];
    if (!a) continue;
    const ok = !a.when || { front: row === 3, back: row === 5, melee: def.range === 1, cheap: def.cost <= 2 }[a.when];
    if (ok && a.stat) for (const k in a.stat) out[k] += a.stat[k];
    if (a.fx?.perTrait) { out.hp += 30 * families; out.dmg += 4 * families; }
  }
  return out;
}
