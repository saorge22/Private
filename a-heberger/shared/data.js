// ─────────────────────────────────────────────────────────────
//  TOUTES LES DONNÉES DU JEU : unités, familles, objets, règles.
//  C'est le fichier à modifier pour équilibrer ou ajouter du contenu.
//  Les tableaux [a, b, c] = valeurs pour 1, 2 et 3 étoiles.
// ─────────────────────────────────────────────────────────────

export const GAME_NAME = 'Arène Tactique';

export const STAR_HP = [1, 1.8, 3.24];
export const STAR_AD = [1, 1.5, 2.25];

// Dans les textes : {x} = valeur fixe ; {x*} = valeur augmentée par la puissance magique.
export const UNITS = {
  // ── 1 pièce ──
  spore: {
    name: 'Spore de Peste', cost: 1, traits: ['poison'], role: 'Tank', size: 66,
    hp: 650, ad: 45, as: 0.6, armor: 35, mr: 35, range: 1, mana: [30, 80],
    ability: { name: 'Nuage de spores', v: { d: [120, 180, 290], h: [160, 220, 320] },
      txt: 'Libère un nuage toxique autour de lui : {d*} dégâts magiques en 3 s aux ennemis adjacents, et récupère {h*} PV.' },
  },
  eclaireur: {
    name: 'Éclaireur du Marais', cost: 1, traits: ['poison'], role: 'Tireur', size: 74, proj: 'dart',
    hp: 480, ad: 48, as: 0.75, armor: 15, mr: 15, range: 4, mana: [0, 60],
    ability: { name: 'Fléchette paralysante', v: { d: [80, 120, 190], s: [1, 1.25, 1.75], p: [3, 3, 4] },
      txt: "Souffle une fléchette sur l'ennemi le plus blessé à portée : {d*} dégâts magiques, étourdit {s} s et applique {p} charges de poison." },
  },
  apprenti: {
    name: 'Apprenti des Arcanes', cost: 1, traits: ['magicien'], role: 'Mage', size: 84, proj: 'arcane',
    hp: 500, ad: 40, as: 0.75, armor: 15, mr: 15, range: 4, mana: [0, 40],
    ability: { name: 'Leçon apprise', v: { d: [185, 280, 440], b: [12, 15, 22] },
      txt: "Lance une orbe à {d*} dégâts magiques. Il apprend à chaque sort : +{b} de puissance magique jusqu'à la fin du combat." },
  },
  elementaliste: {
    name: 'Élémentaliste Junior', cost: 1, traits: ['magicien'], role: 'Mage', size: 72, proj: 'fire',
    hp: 580, ad: 40, as: 0.75, armor: 20, mr: 20, range: 3, mana: [15, 50],
    ability: { name: 'Jonglage élémentaire', v: { f: [165, 250, 390], g: [160, 240, 370], s: [1.5, 1.75, 2.25], a: [320, 480, 750] },
      txt: 'Lance ses orbes à tour de rôle. Feu : {f*} dégâts à la cible et autour. Glace : {g*} dégâts et gèle {s} s. Arcane : {a*} dégâts.' },
  },
  // ── 2 pièces ──
  alchimiste: {
    name: 'Alchimiste Rebelle', cost: 2, traits: ['poison', 'magicien'], role: 'Mage', size: 84, proj: 'flask',
    hp: 580, ad: 45, as: 0.7, armor: 20, mr: 20, range: 3, mana: [20, 70],
    ability: { name: 'Fiole instable', v: { d: [175, 260, 410], z: [50, 75, 120], r: [30, 30, 40] },
      txt: "Jette une fiole sur le groupe d'ennemis le plus serré : {d*} dégâts magiques, puis une flaque d'acide de 4 s ({z*} dégâts/s) qui retire {r} % d'armure et de résistance magique." },
  },
  croc: {
    name: 'Croc-Venin', cost: 2, traits: ['poison'], role: 'Assassin', size: 84,
    hp: 700, ad: 58, as: 0.85, armor: 30, mr: 30, range: 1, mana: [0, 55],
    ability: { name: 'Danse des lames', v: { p: [110, 115, 125], d: [40, 60, 95], m: [30, 30, 30] },
      txt: "Bondit sur l'ennemi le plus faible à 3 cases et le frappe 3 fois : {p} % de son attaque + {d*} dégâts magiques par coup. S'il le tue, il récupère {m} mana." },
  },
  illusionniste: {
    name: 'Illusionniste des Ombres', cost: 2, traits: ['magicien'], role: 'Assassin', size: 88,
    hp: 680, ad: 52, as: 0.8, armor: 30, mr: 30, range: 1, mana: [30, 70],
    ability: { name: "Double d'ombre", v: { d: [240, 360, 570], c: [45, 50, 60] },
      txt: "Laisse un double ({c} % de ses PV et de son attaque) à sa place, se téléporte sur l'ennemi le plus éloigné et lui inflige {d*} dégâts magiques." },
  },
  // ── 3 pièces ──
  gardien: {
    name: 'Gardien du Bourbier', cost: 3, traits: ['poison'], role: 'Tank', size: 100,
    hp: 1050, ad: 65, as: 0.6, armor: 50, mr: 50, range: 1, mana: [50, 100],
    ability: { name: 'Carapace de boue', v: { s: [420, 600, 1000], d: [120, 180, 300], t: [2.5, 2.5, 3] },
      txt: "Se couvre de boue : bouclier de {s*} PV pendant 4 s. Les ennemis à 2 cases subissent {d*} dégâts magiques et sont forcés de l'attaquer pendant {t} s." },
  },
  reine: {
    name: 'Reine des Araignées', cost: 3, traits: ['poison'], role: 'Invocatrice', size: 82, proj: 'web',
    hp: 700, ad: 50, as: 0.7, armor: 20, mr: 20, range: 3, mana: [20, 85],
    ability: { name: 'Ponte royale', v: { d: [160, 240, 400], s: [1.5, 1.75, 2.5], n: [2, 2, 3], h: [200, 320, 620], a: [26, 40, 75] },
      txt: 'Emprisonne sa cible dans une toile : {d*} dégâts magiques et étourdit {s} s. Puis invoque {n} araignées ({h*} PV, {a} attaque).' },
  },
  conjurateur: {
    name: 'Conjurateur de Cristal', cost: 3, traits: ['magicien'], role: 'Protecteur', size: 98, proj: 'crystal',
    hp: 850, ad: 45, as: 0.65, armor: 40, mr: 40, range: 2, mana: [40, 95],
    ability: { name: 'Rempart prismatique', v: { s: [230, 330, 540], d: [210, 315, 520] },
      txt: 'Protège les 3 alliés les plus blessés (lui compris) avec un bouclier de {s*} PV pendant 4 s et tire un rayon qui inflige {d*} dégâts magiques à tous les ennemis en ligne.' },
  },
  magus: {
    name: 'Magus de la Foudre', cost: 3, traits: ['magicien'], role: 'Mage', size: 90, proj: 'bolt',
    hp: 680, ad: 45, as: 0.75, armor: 20, mr: 20, range: 4, mana: [0, 70],
    ability: { name: "Chaîne d'éclairs", v: { d: [250, 375, 600], n: [5, 5, 7] },
      txt: "La foudre frappe la cible pour {d*} dégâts magiques puis rebondit jusqu'à {n} ennemis (−12 % par rebond)." },
  },
  // ── 4 pièces ──
  chimere: {
    name: 'Chimère Toxique', cost: 4, traits: ['poison'], role: 'Combattant', size: 68,
    hp: 1100, ad: 75, as: 0.75, armor: 45, mr: 45, range: 1, mana: [30, 80],
    ability: { name: 'Souffle corrosif', v: { d: [280, 420, 1300], h: [35, 35, 50], p: [4, 4, 8] },
      txt: 'Crache un cône toxique sur 3 cases : {d*} dégâts magiques et {p} charges de poison. Se soigne de {h} % des dégâts infligés.' },
  },
  sorciere: {
    name: 'Sorcière du Venin', cost: 4, traits: ['poison', 'magicien'], role: 'Mage', size: 98, proj: 'venom',
    hp: 800, ad: 50, as: 0.75, armor: 30, mr: 30, range: 4, mana: [20, 80],
    ability: { name: 'Calice maudit', v: { d: [240, 360, 1200], p: [18, 27, 90], h: [140, 210, 700] },
      txt: 'Renverse son calice sur la cible et ses voisins : {d*} dégâts magiques, +{p*} par charge de poison déjà présente. Soigne les 2 alliés les plus blessés de {h*} PV.' },
  },
  invocateur: {
    name: 'Invocateur du Néant', cost: 4, traits: ['magicien'], role: 'Mage', size: 98, proj: 'void',
    hp: 880, ad: 55, as: 0.75, armor: 30, mr: 30, range: 4, mana: [40, 90],
    ability: { name: 'Trou noir', v: { d: [340, 510, 1700], s: [1.25, 1.5, 3] },
      txt: "Ouvre un trou noir sur le plus gros groupe : attire les ennemis à 2 cases vers le centre, les étourdit {s} s et inflige {d*} dégâts magiques." },
  },
  // ── 5 pièces ──
  empereur: {
    name: 'Empereur des Toxines', cost: 5, traits: ['poison'], role: 'Combattant', size: 112,
    hp: 1180, ad: 85, as: 0.8, armor: 50, mr: 55, range: 1, mana: [30, 90],
    ability: { name: 'Moisson toxique', v: { d: [310, 465, 3000], x: [12, 15, 40], h: [7, 9, 20] },
      txt: 'Fauche tous les ennemis à 2 cases : {d*} dégâts magiques, et exécute ceux tombés sous {x} % de PV. Récupère {h} % de ses PV max par ennemi touché.' },
  },
  archimage: {
    name: 'Archimage du Temps', cost: 5, traits: ['magicien'], role: 'Mage', size: 108, proj: 'time',
    hp: 900, ad: 55, as: 0.75, armor: 30, mr: 30, range: 4, mana: [40, 100],
    ability: { name: 'Arrêt du temps', v: { d: [230, 345, 2500], s: [1.4, 1.75, 5], h: [10, 15, 50] },
      txt: 'Fige TOUS les ennemis {s} s et leur inflige {d*} dégâts magiques. Remonte le temps pour ses alliés : ils récupèrent {h} % de leurs PV max.' },
  },
};
for (const [id, u] of Object.entries(UNITS)) u.id = id;

// Invocation (n'apparaît pas en boutique)
export const SPIDERLING = { name: 'Araignée', cost: 0, traits: [], role: 'Invocation', size: 36, sprite: 'reine',
  hp: 260, ad: 32, as: 0.9, armor: 10, mr: 10, range: 1, mana: [0, 0] };

export const TRAITS = {
  poison: {
    name: 'Poison', color: '#a8e04a',
    steps: [2, 4, 6, 9],
    // dps : dégâts/s de chaque charge (max 10 charges, 4 s). Indice 0 = sans synergie.
    dps: [2, 4, 12, 32, 85],
    txt: 'Les attaques des unités Poison ajoutent une charge de poison (10 max, 4 s). La puissance et l’attaque bonus de l’unité renforcent son poison.',
    stepTxt: ['4 dégâts/s par charge', '12 dégâts/s par charge', '32 dégâts/s ; les ennemis empoisonnés se soignent 50 % moins', '85 dégâts/s ; un ennemi empoisonné qui meurt contamine ses voisins'],
  },
  magicien: {
    name: 'Magicien', color: '#c58cf5',
    steps: [2, 4, 6, 9],
    ap: [0, 20, 35, 45, 55],
    txt: 'Les Magiciens gagnent de la puissance magique.',
    stepTxt: ['+20 de puissance', '+35 de puissance', '+45 de puissance', '+55 de puissance ; chaque sort est relancé à 30 % de sa force'],
  },
};
export const POISON_MAX = 10;

// ── Objets ──
// ad/as/crit : en % ; ap, armor, mr, hp, mana : valeurs fixes
export const COMPONENTS = {
  epee: { name: 'Épée du Duelliste', s: { ad: 15 } },
  arc: { name: 'Arc Courbe', s: { as: 15 } },
  baguette: { name: 'Baguette Runique', s: { ap: 15 } },
  larme: { name: 'Larme de Lune', s: { mana: 15 } },
  armure: { name: 'Plastron de Fer', s: { armor: 20, mr: 20 } },
  ceinture: { name: 'Ceinture de Géant', s: { hp: 150 } },
};
const C = (a, b, name, txt, extra) => [a + '+' + b, { name, txt, from: [a, b], extra: extra || {} }];
export const COMBOS = Object.fromEntries([
  C('epee', 'epee', 'Lame du Fléau', '+35 % d’attaque supplémentaires.', { ad: 35 }),
  C('epee', 'arc', 'Tueuse de Géants', '+25 % de dégâts contre les ennemis de plus de 1500 PV max.'),
  C('epee', 'baguette', 'Lame Vampirique', 'Se soigne de 22 % de tous les dégâts infligés.'),
  C('epee', 'larme', 'Lance du Prophète', 'Chaque attaque donne 6 mana de plus.'),
  C('epee', 'armure', 'Ange Gardien', 'Une fois par combat, à 40 % PV : intouchable 1 s et récupère 25 % de ses PV max.'),
  C('epee', 'ceinture', 'Hache du Titan', 'Les attaques infligent en plus 3 % des PV max du porteur à la cible et à ses voisins.'),
  C('arc', 'arc', 'Canon à Répétition', '+1 portée et +20 % de vitesse d’attaque.', { as: 20, range: 1 }),
  C('arc', 'baguette', 'Lame Enragée', 'Chaque attaque donne +5 % de vitesse d’attaque (sans limite).'),
  C('arc', 'larme', 'Foudre Statique', 'Toutes les 3 attaques, un éclair inflige 60 dégâts magiques à 4 ennemis.'),
  C('arc', 'armure', 'Résolution du Titan', 'Chaque attaque donnée ou reçue : +2 % d’attaque et +2 de puissance (25 fois max).'),
  C('arc', 'ceinture', 'Dent du Fauve', 'Après un sort : +50 % de vitesse d’attaque pendant 5 s.'),
  C('baguette', 'baguette', 'Couronne de l’Archimage', '+45 de puissance supplémentaires.', { ap: 45 }),
  C('baguette', 'larme', 'Bâton de l’Archange', '+20 de puissance toutes les 5 s.'),
  C('baguette', 'armure', 'Étincelle Ionique', 'Les ennemis à 2 cases perdent 30 % de résistance magique.'),
  C('baguette', 'ceinture', 'Grimoire Interdit', 'Les sorts brûlent 5 s : 1,2 % des PV max par seconde et soins réduits de 50 %.'),
  C('larme', 'larme', 'Coiffe d’Azur', 'Après un sort, récupère 20 mana.', { mana: 10 }),
  C('larme', 'armure', 'Serment du Protecteur', 'Au lancement d’un sort, gagne un bouclier de 20 % de ses PV max pendant 4 s.'),
  C('larme', 'ceinture', 'Rédemption', 'Toutes les 4 s, soigne les alliés à 1 case (et le porteur) de 12 % de leurs PV manquants.'),
  C('armure', 'armure', 'Cotte Épineuse', '+25 d’armure et de résistance ; renvoie 60 dégâts magiques à qui l’attaque.', { armor: 25, mr: 25 }),
  C('armure', 'ceinture', 'Cape Solaire', 'Brûle les ennemis à 2 cases : 1 % de leurs PV max par seconde et soins réduits de 50 %.'),
  C('ceinture', 'ceinture', 'Cœur de Colosse', '+500 PV supplémentaires.', { hp: 500 }),
]);
const order = Object.keys(COMPONENTS);
export const isComponent = (id) => id in COMPONENTS;
export function combine(a, b) {
  if (!isComponent(a) || !isComponent(b)) return null;
  return order.indexOf(a) <= order.indexOf(b) ? a + '+' + b : b + '+' + a;
}
export const itemInfo = (id) => COMPONENTS[id] || COMBOS[id];
export function itemStats(id) {
  const out = {};
  const add = (s) => { for (const k in s) out[k] = (out[k] || 0) + s[k]; };
  if (isComponent(id)) add(COMPONENTS[id].s);
  else { const c = COMBOS[id]; c.from.forEach((f) => add(COMPONENTS[f].s)); add(c.extra); }
  return out;
}

// ── Règles de la partie ──
export const RULES = {
  maxPlayers: 8, startHp: 100, benchSize: 9, itemMax: 18, shopSize: 5, maxLevel: 9,
  planTime: 32, firstPlanTime: 25, draftStep: 4, draftLast: 8, resultTime: 4,
  reroll: 2, xpCost: 4, xpGain: 4, xpPerRound: 2,
  // XP nécessaire pour passer du niveau N au suivant
  xp: { 1: 2, 2: 2, 3: 6, 4: 10, 5: 20, 6: 36, 7: 52, 8: 76 },
  // Chances (%) en boutique, par niveau, pour les unités à 1/2/3/4/5 pièces
  odds: { 1: [100, 0, 0, 0, 0], 2: [100, 0, 0, 0, 0], 3: [75, 25, 0, 0, 0], 4: [55, 30, 15, 0, 0], 5: [45, 33, 20, 2, 0],
    6: [30, 40, 25, 5, 0], 7: [19, 30, 38, 12, 1], 8: [16, 22, 32, 25, 5], 9: [10, 17, 28, 30, 15] },
  // Exemplaires de chaque unité dans la réserve commune
  pool: { 1: 30, 2: 25, 3: 18, 4: 12, 5: 10 },
  stageDamage: [0, 0, 2, 5, 8, 11, 14, 18],
};
export const xpNeeded = (lvl) => RULES.xp[lvl] || 0;

export function sellValue(u) {
  const c = UNITS[u.id].cost, n = [1, 3, 9][u.star - 1];
  return c === 1 || u.star === 1 ? c * n : c * n - 1;
}
// Coffres d'intérêts : un par tranche de 10 or gardée, 5 au maximum
export const interestOf = (gold) => Math.min(5, Math.floor(gold / 10));
export const streakGold = (s) => { s = Math.abs(s); return s >= 5 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0; };

// Familles actives d'un groupe d'unités : { poison: {n, lvl}, ... } (lvl = palier 0 à 4)
export function traitsOf(units) {
  const out = {};
  for (const t in TRAITS) {
    const n = new Set(units.filter((u) => UNITS[u.id] && UNITS[u.id].traits.includes(t)).map((u) => u.id)).size;
    out[t] = { n, lvl: TRAITS[t].steps.filter((s) => n >= s).length };
  }
  return out;
}

// ── Monstres ── (n'apparaissent jamais en boutique ; art : repères de l'image public/img/monstres/<id>.svg)
const art = (bw, bh, ax = 210) => ({ w: 420, h: 420, ax, ay: 402, bw, bh });
export const MOBS = {
  gluant: { name: 'Gluant', role: 'Monstre', size: 62, hp: 160, ad: 14, as: 0.6, armor: 0, mr: 0, range: 1, mana: [0, 0], art: art(345, 316) },
  golem: { name: 'Golem de pierre', role: 'Monstre', size: 100, hp: 1000, ad: 62, as: 0.55, armor: 40, mr: 20, range: 1, mana: [0, 90], art: art(410, 372),
    ability: { name: 'Fracas', v: { d: [110], s: [0.75] }, txt: 'Frappe le sol : {d*} dégâts magiques aux ennemis adjacents et les étourdit {s} s.' } },
  loup: { name: 'Loup des brumes', role: 'Monstre', size: 80, hp: 1150, ad: 78, as: 0.9, armor: 25, mr: 25, range: 1, mana: [0, 0], art: art(402, 362) },
  rapace: { name: 'Rapace enragé', role: 'Monstre', size: 82, hp: 1500, ad: 105, as: 0.9, armor: 30, mr: 30, range: 1, mana: [0, 0], art: art(412, 396) },
  dragon: { name: 'Dragon des cendres', role: 'Boss', size: 170, wide: 175, hp: 11000, ad: 230, as: 0.8, armor: 60, mr: 60, range: 2, mana: [30, 90], proj: 'fire', art: art(414, 394, 200),
    ability: { name: 'Souffle de feu', v: { d: [420] }, txt: 'Crache un cône de flammes sur 3 cases : {d*} dégâts magiques.' } },
  oeil: { name: 'Œil du Gouffre', role: 'Boss', size: 175, wide: 180, hp: 17000, ad: 300, as: 0.8, armor: 70, mr: 70, range: 4, mana: [30, 90], proj: 'void', art: art(410, 402),
    ability: { name: 'Regard du Gouffre', v: { d: [600], s: [1] }, txt: 'Un rayon inflige {d*} dégâts magiques à tous les ennemis en ligne et les étourdit {s} s.' } },
};
for (const [id, m] of Object.entries(MOBS)) Object.assign(m, { id, cost: 0, traits: [] });

// ── Manches de monstres ── (rangées 3 à 5, 3 = première ligne)
// drops : butins de la manche ; chance : probabilité que chaque butin soit un objet (sinon 2 or) ; min : objets garantis
const M = (id, r, c, hp = 1, ad = 1) => ({ id, r, c, star: 1, items: [], neutral: true, hpMul: hp, adMul: ad });
export const MONSTERS = {
  '1-2': { name: 'Gluants', drops: 1, chance: 0.6, min: 0, gold: 1, units: [M('gluant', 3, 2), M('gluant', 3, 4)] },
  '1-3': { name: 'Bande de gluants', drops: 1, chance: 0.6, min: 0, gold: 2, units: [M('gluant', 3, 2, 1.4), M('gluant', 3, 4, 1.4), M('gluant', 4, 3, 1.4)] },
  '1-4': { name: 'Nuée de gluants', drops: 2, chance: 0.6, min: 1, gold: 3, units: [M('gluant', 3, 2, 2, 1.6), M('gluant', 3, 4, 2, 1.6), M('gluant', 4, 3, 2.2, 1.6)] },
  2: { name: 'Golems de pierre', drops: 4, chance: 0.7, min: 2, gold: 2, units: [M('golem', 3, 3, 2, 1.6), M('golem', 4, 2, 1.4, 1.4), M('golem', 4, 4, 1.4, 1.4)] },
  3: { name: 'Meute de loups', drops: 4, chance: 0.7, min: 2, gold: 3, units: [M('loup', 3, 3, 2.5, 2), ...[[3, 1], [3, 5], [4, 2], [4, 4]].map(([r, c]) => M('loup', r, c, 1.7, 1.7))] },
  4: { name: 'Rapaces enragés', drops: 4, chance: 0.7, min: 2, gold: 4, units: [M('rapace', 3, 3, 4, 2.6), ...[[3, 1], [3, 5], [4, 2], [4, 4]].map(([r, c]) => M('rapace', r, c, 2, 2))] },
  5: { name: 'Dragon des cendres', drops: 5, chance: 0.75, min: 3, gold: 5, units: [M('dragon', 4, 3, 2, 2)] },
  6: { name: 'Œil du Gouffre', drops: 5, chance: 0.75, min: 3, gold: 6, units: [M('oeil', 4, 3, 2, 2)] },
};
export const monstersFor = (stage, round) => MONSTERS[stage + '-' + round] || MONSTERS[Math.min(stage, 6)];

// Type d'une manche : 'draft' (carrousel), 'pve' ou 'pvp'
export function roundType(stage, round) {
  if (stage === 1) return round === 1 ? 'draft' : 'pve';
  if (round === 4) return 'draft';
  return round === 7 ? 'pve' : 'pvp';
}
export const roundsIn = (stage) => (stage === 1 ? 4 : 7);
