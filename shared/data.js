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
    name: 'Spore de Peste', cost: 1, traits: ['poison', 'rempart'], role: 'Tank', size: 66,
    hp: 650, ad: 45, as: 0.6, armor: 35, mr: 35, range: 1, mana: [30, 80],
    ability: { name: 'Nuage de spores', v: { d: [110, 165, 265], h: [120, 170, 260] },
      txt: 'Libère un nuage toxique autour de lui : {d*} dégâts magiques en 3 s aux ennemis adjacents, et récupère {h*} PV.' },
  },
  eclaireur: {
    name: 'Éclaireur du Marais', cost: 1, traits: ['poison', 'tireur'], role: 'Tireur', size: 74, proj: 'dart',
    hp: 480, ad: 48, as: 0.75, armor: 15, mr: 15, range: 4, mana: [0, 60],
    ability: { name: 'Fléchette paralysante', v: { d: [80, 120, 190], s: [1, 1.25, 1.75], p: [3, 3, 4] },
      txt: "Souffle une fléchette sur l'ennemi le plus blessé à portée : {d*} dégâts magiques, étourdit {s} s et applique {p} charges de poison." },
  },
  apprenti: {
    name: 'Apprenti des Arcanes', cost: 1, traits: ['magicien', 'givre'], role: 'Mage', size: 84, proj: 'arcane',
    hp: 500, ad: 40, as: 0.75, armor: 15, mr: 15, range: 4, mana: [0, 40],
    ability: { name: 'Leçon apprise', v: { d: [185, 280, 440], b: [12, 15, 22] },
      txt: "Lance une orbe à {d*} dégâts magiques. Il apprend à chaque sort : +{b} de puissance magique jusqu'à la fin du combat." },
  },
  elementaliste: {
    name: 'Élémentaliste Junior', cost: 1, traits: ['magicien', 'braise', 'givre'], role: 'Mage', size: 72, proj: 'fire',
    hp: 580, ad: 40, as: 0.75, armor: 20, mr: 20, range: 3, mana: [15, 50],
    ability: { name: 'Jonglage élémentaire', v: { f: [150, 225, 350], g: [140, 210, 325], s: [1.25, 1.5, 2], a: [280, 420, 660] },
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
    name: 'Croc-Venin', cost: 2, traits: ['poison', 'assassin'], role: 'Assassin', size: 84,
    hp: 700, ad: 58, as: 0.85, armor: 30, mr: 30, range: 1, mana: [0, 55],
    ability: { name: 'Danse des lames', v: { p: [110, 115, 125], d: [40, 60, 95], m: [30, 30, 30] },
      txt: "Bondit sur l'ennemi le plus faible à 3 cases et le frappe 3 fois : {p} % de son attaque + {d*} dégâts magiques par coup. S'il le tue, il récupère {m} mana." },
  },
  illusionniste: {
    name: 'Illusionniste des Ombres', cost: 2, traits: ['magicien', 'ombre', 'assassin'], role: 'Assassin', size: 88,
    hp: 680, ad: 52, as: 0.8, armor: 30, mr: 30, range: 1, mana: [30, 70],
    ability: { name: "Double d'ombre", v: { d: [185, 278, 440], c: [25, 30, 40] },
      txt: "Laisse un double ({c} % de ses PV et de son attaque) à sa place, se téléporte sur l'ennemi le plus éloigné et lui inflige {d*} dégâts magiques." },
  },
  // ── 3 pièces ──
  gardien: {
    name: 'Gardien du Bourbier', cost: 3, traits: ['poison', 'sylvestre', 'rempart'], role: 'Tank', size: 100,
    hp: 1050, ad: 65, as: 0.6, armor: 50, mr: 50, range: 1, mana: [50, 100],
    ability: { name: 'Carapace de boue', v: { s: [300, 430, 750], d: [90, 135, 225], t: [1.25, 1.5, 2] },
      txt: "Se couvre de boue : bouclier de {s*} PV pendant 4 s. Les ennemis à 2 cases subissent {d*} dégâts magiques et sont forcés de l'attaquer pendant {t} s." },
  },
  reine: {
    name: 'Reine des Araignées', cost: 3, traits: ['poison', 'sylvestre'], role: 'Invocatrice', size: 82, proj: 'web',
    hp: 700, ad: 50, as: 0.7, armor: 20, mr: 20, range: 3, mana: [20, 85],
    ability: { name: 'Ponte royale', v: { d: [180, 270, 450], s: [1.5, 1.75, 2.5], n: [2, 2, 3], h: [230, 360, 680], a: [30, 46, 85] },
      txt: 'Emprisonne sa cible dans une toile : {d*} dégâts magiques et étourdit {s} s. Puis invoque {n} araignées ({h*} PV, {a} attaque).' },
  },
  conjurateur: {
    name: 'Conjurateur de Cristal', cost: 3, traits: ['magicien', 'rempart'], role: 'Protecteur', size: 98, proj: 'crystal',
    hp: 850, ad: 45, as: 0.65, armor: 40, mr: 40, range: 2, mana: [40, 95],
    ability: { name: 'Rempart prismatique', v: { s: [230, 330, 540], d: [210, 315, 520] },
      txt: 'Protège les 3 alliés les plus blessés (lui compris) avec un bouclier de {s*} PV pendant 4 s et tire un rayon qui inflige {d*} dégâts magiques à tous les ennemis en ligne.' },
  },
  magus: {
    name: 'Magus de la Foudre', cost: 3, traits: ['magicien', 'celeste'], role: 'Mage', size: 90, proj: 'bolt',
    hp: 680, ad: 45, as: 0.75, armor: 20, mr: 20, range: 4, mana: [0, 70],
    ability: { name: "Chaîne d'éclairs", v: { d: [285, 428, 680], n: [5, 5, 7] },
      txt: "La foudre frappe la cible pour {d*} dégâts magiques puis rebondit jusqu'à {n} ennemis (−12 % par rebond)." },
  },
  // ── 4 pièces ──
  chimere: {
    name: 'Chimère Toxique', cost: 4, traits: ['poison', 'guerrier'], role: 'Combattant', size: 68,
    hp: 1100, ad: 75, as: 0.75, armor: 45, mr: 45, range: 1, mana: [30, 80],
    ability: { name: 'Souffle corrosif', v: { d: [280, 420, 1300], h: [35, 35, 50], p: [4, 4, 8] },
      txt: 'Crache un cône toxique sur 3 cases : {d*} dégâts magiques et {p} charges de poison. Se soigne de {h} % des dégâts infligés.' },
  },
  sorciere: {
    name: 'Sorcière du Venin', cost: 4, traits: ['poison', 'magicien'], role: 'Mage', size: 98, proj: 'venom',
    hp: 800, ad: 50, as: 0.75, armor: 30, mr: 30, range: 4, mana: [20, 80],
    ability: { name: 'Calice maudit', v: { d: [290, 435, 1400], p: [18, 27, 90], h: [180, 270, 800] },
      txt: 'Renverse son calice sur la cible et ses voisins : {d*} dégâts magiques, +{p*} par charge de poison déjà présente. Soigne les 2 alliés les plus blessés de {h*} PV.' },
  },
  invocateur: {
    name: 'Invocateur du Néant', cost: 4, traits: ['magicien', 'ombre'], role: 'Mage', size: 98, proj: 'void',
    hp: 880, ad: 55, as: 0.75, armor: 30, mr: 30, range: 4, mana: [40, 90],
    ability: { name: 'Trou noir', v: { d: [310, 465, 1600], s: [1, 1.25, 2.75] },
      txt: "Ouvre un trou noir sur le plus gros groupe : attire les ennemis à 2 cases vers le centre, les étourdit {s} s et inflige {d*} dégâts magiques." },
  },
  // ── 5 pièces ──
  empereur: {
    name: 'Empereur des Toxines', cost: 5, traits: ['poison', 'mortvivant'], role: 'Combattant', size: 112,
    hp: 1180, ad: 85, as: 0.8, armor: 50, mr: 55, range: 1, mana: [30, 90],
    ability: { name: 'Moisson toxique', v: { d: [310, 465, 3000], x: [12, 15, 40], h: [7, 9, 20] },
      txt: 'Fauche tous les ennemis à 2 cases : {d*} dégâts magiques, et exécute ceux tombés sous {x} % de PV. Récupère {h} % de ses PV max par ennemi touché.' },
  },
  archimage: {
    name: 'Archimage du Temps', cost: 5, traits: ['magicien', 'eternel'], role: 'Mage', size: 108, proj: 'time',
    hp: 900, ad: 55, as: 0.75, armor: 30, mr: 30, range: 4, mana: [40, 100],
    ability: { name: 'Arrêt du temps', v: { d: [230, 345, 2500], s: [1.4, 1.75, 5], h: [10, 15, 50] },
      txt: 'Fige TOUS les ennemis {s} s et leur inflige {d*} dégâts magiques. Remonte le temps pour ses alliés : ils récupèrent {h} % de leurs PV max.' },
  },
};
// ── Unités dessinées par tools/make_skins.mjs ──
// color : couleur principale. Pour mettre ta propre image : voir README (« Remplacer un skin »).
// N(nom, prix, familles, rôle, couleur, [PV, attaque, vitesse, armure, résistance, portée], mana, projectile, nom du sort, valeurs, texte)
const N = (name, cost, traits, role, color, [hp, ad, as, armor, mr, range], mana, proj, sort, v, txt) =>
  ({ name, cost, traits: traits.split(' '), role, color, size: 70 + cost * 5, hp, ad, as, armor, mr, range, mana, ...(proj && { proj }), ability: { name: sort, v, txt }, art: { w: 420, h: 420, ax: 214, ay: 400, bw: 300, bh: 360 } });
Object.assign(UNITS, {
  // 1 pièce
  squelette: N('Soldat Squelette', 1, 'mortvivant guerrier', 'Combattant', '#b9ad8c', [630, 52, 0.7, 30, 30, 1], [0, 60], null, 'Coup d’os', { d: [235, 350, 555], b: [22, 26, 35] },
    'Frappe sa cible : {d*} dégâts magiques, et gagne +{b} % d’attaque jusqu’à la fin du combat.'),
  chasseur: N('Chasseur des Neiges', 1, 'givre tireur', 'Tireur', '#4aa3d8', [480, 50, 0.72, 15, 15, 4], [0, 65], 'ice', 'Flèche perçante', { d: [150, 225, 360] },
    'Tire une flèche de glace qui traverse tous les ennemis en ligne : {d*} dégâts magiques et les ralentit.'),
  gobelin: N('Gobelin Incendiaire', 1, 'braise tireur', 'Tireur', '#e07a2c', [490, 46, 0.72, 15, 15, 3], [0, 60], 'fire', 'Baril explosif', { d: [200, 300, 475], b: [1.5, 1.8, 2.4] },
    'Lance un baril sur sa cible : {d*} dégâts magiques à elle et à ses voisins, et les brûle 3 s ({b} % des PV max par seconde).'),
  racine: N('Racine Vive', 1, 'sylvestre rempart', 'Tank', '#4c9a3f', [680, 45, 0.55, 38, 35, 1], [35, 90], null, 'Écorce', { s: [270, 380, 600], t: [1, 1.25, 1.75] },
    'Se couvre d’écorce : bouclier de {s*} PV pendant 4 s, et enracine sa cible (étourdie {t} s).'),
  voleur: N('Voleur des Ruelles', 1, 'ombre assassin', 'Assassin', '#7a56b8', [540, 55, 0.8, 22, 22, 1], [0, 50], null, 'Coup bas', { p: [430, 450, 490], m: [20, 25, 35] },
    'Poignarde sa cible : {p} % de son attaque en dégâts physiques, et lui vole {m} mana.'),
  milicien: N('Milicien de Braise', 1, 'braise guerrier', 'Combattant', '#c23a34', [640, 52, 0.7, 32, 30, 1], [0, 60], null, 'Lame ardente', { d: [130, 195, 310], a: [50, 60, 80] },
    'Enflamme son épée : {d*} dégâts magiques à la cible, puis +{a} % de vitesse d’attaque pendant 4 s.'),
  // 2 pièces
  archere: N('Archère Sylvestre', 2, 'sylvestre tireur', 'Tireur', '#4fa35a', [560, 55, 0.75, 18, 18, 4], [0, 60], 'leaf', 'Volée de flèches', { p: [235, 240, 260], n: [3, 3, 5] },
    'Décoche une flèche sur les {n} ennemis les plus proches : {p} % de son attaque en dégâts physiques chacune.'),
  chevalier: N('Chevalier d’Os', 2, 'mortvivant rempart', 'Tank', '#b5a98a', [800, 54, 0.6, 42, 40, 1], [30, 80], null, 'Armure d’ossements', { s: [380, 545, 880], r: [20, 25, 40] },
    'Se fabrique une armure : bouclier de {s*} PV pendant 4 s, et +{r} d’armure et de résistance jusqu’à la fin du combat.'),
  lame: N('Lame de Givre', 2, 'givre assassin', 'Assassin', '#53b4dd', [660, 58, 0.8, 28, 28, 1], [0, 60], null, 'Estoc glacé', { d: [220, 330, 520], t: [1, 1.25, 1.75] },
    'Transperce sa cible : {d*} dégâts magiques et la gèle {t} s.'),
  garde: N('Garde d’Obsidienne', 2, 'ombre guerrier', 'Combattant', '#5b4a86', [750, 58, 0.7, 35, 32, 1], [0, 65], null, 'Tourbillon d’ombre', { d: [185, 278, 440], h: [85, 125, 200] },
    'Tournoie : {d*} dégâts magiques aux ennemis adjacents, et récupère {h*} PV par ennemi touché.'),
  golemlave: N('Golem de Lave', 2, 'braise rempart', 'Tank', '#cf4a2a', [820, 52, 0.55, 42, 38, 1], [30, 85], null, 'Flaque de lave', { d: [130, 195, 310], z: [75, 112, 180] },
    'Frappe le sol : {d*} dégâts magiques autour de lui, puis une flaque de lave de 3 s inflige {z*} dégâts par seconde.'),
  ours: N('Druide Ours', 2, 'sylvestre guerrier', 'Combattant', '#8a5a34', [790, 58, 0.7, 34, 32, 1], [20, 75], null, 'Rugissement', { h: [240, 350, 560], a: [25, 30, 45] },
    'Rugit : récupère {h*} PV et donne +{a} % de vitesse d’attaque pendant 4 s à ses alliés à 2 cases (lui compris).'),
  // 3 pièces
  liche: N('Liche des Glaces', 3, 'mortvivant givre', 'Mage', '#3f8fd0', [680, 45, 0.7, 22, 22, 4], [20, 85], 'ice', 'Blizzard', { d: [125, 188, 300] },
    'Déclenche un blizzard de 3 s sur le plus gros groupe (2 cases) : {d*} dégâts magiques par seconde et ralentit les ennemis.'),
  fantome: N('Archer Fantôme', 3, 'mortvivant ombre tireur', 'Tireur', '#7d5cc4', [640, 65, 0.75, 20, 20, 4], [0, 70], 'soul', 'Flèche d’âme', { p: [430, 450, 490] },
    'Vise l’ennemi qui a le moins de PV, où qu’il soit : {p} % de son attaque en dégâts bruts, qui ignorent l’armure.'),
  drakonide: N('Drakonide Ardent', 3, 'draconique braise guerrier', 'Combattant', '#d2452f', [920, 66, 0.72, 38, 36, 1], [30, 85], null, 'Charge du dragon', { d: [240, 360, 590], t: [0.9, 1.1, 1.6] },
    'Bondit sur le plus gros groupe d’ennemis : {d*} dégâts magiques aux ennemis adjacents, étourdis {t} s.'),
  paladin: N('Paladin Solaire', 3, 'celeste rempart', 'Protecteur', '#d9a82e', [930, 54, 0.6, 46, 44, 1], [40, 95], null, 'Lumière protectrice', { h: [380, 550, 900], d: [160, 240, 390] },
    'Soigne l’allié le plus blessé de {h*} PV ; la lumière inflige {d*} dégâts magiques aux ennemis autour de lui.'),
  panthere: N('Panthère Nocturne', 3, 'sylvestre assassin', 'Assassin', '#2f8a5c', [760, 68, 0.85, 30, 30, 1], [0, 60], null, 'Lacération', { d: [120, 180, 290], a: [40, 45, 60] },
    'Lacère sa cible, qui saigne 3 s : {d*} dégâts magiques par seconde. La panthère gagne +{a} % de vitesse d’attaque pendant 3 s.'),
  // 4 pièces
  colosse: N('Colosse de Givre', 4, 'givre rempart', 'Tank', '#5cc0e6', [1180, 68, 0.6, 52, 50, 1], [50, 110], null, 'Avalanche', { d: [230, 345, 1200], t: [1.6, 1.9, 4] },
    'Déclenche une avalanche à 2 cases : {d*} dégâts magiques et gèle les ennemis {t} s.'),
  vouivre: N('Vouivre des Bois', 4, 'draconique sylvestre', 'Mage', '#3fa04a', [900, 55, 0.75, 32, 32, 3], [30, 90], 'leaf', 'Pluie de ronces', { d: [270, 405, 1400], n: [4, 4, 8], t: [0.75, 1, 2] },
    'Fait jaillir des ronces sous {n} ennemis au hasard : {d*} dégâts magiques et les enracine {t} s.'),
  sablier: N('Gardienne du Sablier', 4, 'eternel tireur', 'Tireur', '#d8a33a', [800, 72, 0.8, 25, 25, 5], [0, 70], 'sand', 'Rafale temporelle', { n: [8, 8, 14], p: [140, 146, 260] },
    'Accélère le temps et tire {n} projectiles sur les ennemis les plus proches : {p} % de son attaque en dégâts physiques chacun.'),
  vampire: N('Comte Vampire', 4, 'mortvivant assassin', 'Assassin', '#9c2440', [940, 76, 0.85, 36, 36, 1], [0, 70], null, 'Baiser de sang', { d: [380, 570, 2000], h: [60, 60, 80] },
    'Fond sur l’ennemi qui a le moins de PV : {d*} dégâts magiques, et se soigne de {h} % des dégâts infligés.'),
  // 5 pièces (légendaires)
  phenix: N('Phénix', 5, 'braise', 'Mage', '#f0802a', [950, 60, 0.8, 34, 34, 4], [30, 100], 'fire', 'Pluie de flammes', { d: [300, 450, 2800], b: [2.5, 3, 6], h: [25, 30, 60] },
    'Embrase TOUS les ennemis : {d*} dégâts magiques et les brûle 4 s ({b} % des PV max par seconde). Récupère {h} % de ses PV max.'),
  ancien: N('Dragon Ancestral', 5, 'draconique celeste', 'Combattant', '#3c6fd8', [1200, 84, 0.75, 50, 50, 2], [40, 110], 'sun', 'Météore céleste', { d: [480, 720, 4000], t: [1.5, 2, 5] },
    'Appelle un météore sur le plus gros groupe (2 cases) : {d*} dégâts magiques et étourdit {t} s.'),
  faucheuse: N('Faucheuse des Ombres', 5, 'ombre', 'Assassin', '#4a3570', [1050, 90, 0.9, 42, 42, 1], [0, 80], null, 'Moisson d’âmes', { n: [3, 3, 6], d: [380, 570, 3200], b: [25, 30, 60] },
    'Frappe d’un coup les {n} ennemis qui ont le moins de PV, où qu’ils soient : {d*} dégâts magiques. Chaque mort lui donne +{b} % d’attaque pour le combat.'),
});
for (const [id, u] of Object.entries(UNITS)) u.id = id;

// Invocation (n'apparaît pas en boutique)
export const SPIDERLING = { name: 'Araignée', cost: 0, traits: [], role: 'Invocation', size: 36, sprite: 'reine',
  hp: 260, ad: 32, as: 0.9, armor: 10, mr: 10, range: 1, mana: [0, 0] };

export const TRAITS = {
  poison: {
    name: 'Poison', color: '#a8e04a',
    steps: [2, 4, 6, 9],
    // dps : dégâts/s de chaque charge (max 10 charges, 4 s). Indice 0 = sans synergie.
    dps: [2, 4, 12, 28, 75],
    txt: 'Les attaques des unités Poison ajoutent une charge de poison (10 max, 4 s). La puissance et l’attaque bonus de l’unité renforcent son poison.',
    stepTxt: ['4 dégâts/s par charge', '12 dégâts/s par charge', '28 dégâts/s ; les ennemis empoisonnés se soignent 50 % moins', '75 dégâts/s ; un ennemi empoisonné qui meurt contamine ses voisins'],
  },
  magicien: {
    name: 'Magicien', color: '#c58cf5',
    steps: [2, 4, 6, 9],
    ap: [0, 20, 35, 45, 55],
    txt: 'Les Magiciens gagnent de la puissance magique.',
    stepTxt: ['+20 de puissance', '+35 de puissance', '+45 de puissance', '+55 de puissance ; chaque sort est relancé à 30 % de sa force'],
  },
  // glyph : dessin de l'icône (64 x 64), coloré avec color
  braise: { name: 'Braise', color: '#ff8a4a', steps: [2, 4, 6], burn: [0, 2, 4, 6.5],
    txt: 'Les attaques et les sorts des unités Braise brûlent leurs cibles 3 s : dégâts bruts, et soins réduits de 50 %.',
    stepTxt: ['2 % des PV max par seconde', '4 % des PV max par seconde', '6,5 % des PV max par seconde'],
    glyph: '<path d="M33 5C36 18 50 24 50 41A18 18 0 0 1 14 41C14 31 21 27 22 17C28 20 30 25 30 30C35 24 35 14 33 5Z" fill="C"/><path d="M32 34C35 40 41 42 40 49A8 8 0 0 1 24 49C24 43 30 41 32 34Z" fill="#fff3c4"/>' },
  givre: { name: 'Givre', color: '#8fdcff', steps: [2, 4, 6], slow: [0, 15, 28, 45], dmg: [0, 15, 30, 50],
    txt: 'Les attaques et les sorts des unités Givre ralentissent leurs cibles, et elles font plus de dégâts aux ennemis ralentis.',
    stepTxt: ['−15 % de vitesse d’attaque ; +15 % de dégâts', '−28 % de vitesse d’attaque ; +30 % de dégâts', '−45 % de vitesse d’attaque ; +50 % de dégâts'],
    glyph: '<path d="M32 5V59M9 18L55 46M55 18L9 46M24 9L32 17L40 9M24 55L32 47L40 55M9 29L19 24L18 13M55 35L45 40L46 51M55 29L45 24L46 13M9 35L19 40L18 51" stroke="C" stroke-width="5" fill="none" stroke-linecap="round"/>' },
  ombre: { name: 'Ombre', color: '#a98bf0', steps: [2, 4, 6], dmg: [0, 8, 18, 35],
    txt: 'Les unités Ombre font plus de dégâts. La première fois qu’elles passent sous 50 % de PV, elles disparaissent 1 s : plus rien ne peut les toucher.',
    stepTxt: ['+8 % de dégâts', '+18 % de dégâts', '+35 % de dégâts'],
    glyph: '<path d="M42 7A26 26 0 1 0 57 42A21 21 0 0 1 42 7Z" fill="C"/><path d="M46 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#fff"/>' },
  sylvestre: { name: 'Sylvestre', color: '#6fd07a', steps: [2, 4, 6], hp: [0, 100, 230, 420], regen: [0, 1, 1.8, 3],
    txt: 'Les unités Sylvestre gagnent des PV et se régénèrent chaque seconde.',
    stepTxt: ['+100 PV ; 1 % des PV max par seconde', '+230 PV ; 1,8 % des PV max par seconde', '+420 PV ; 3 % des PV max par seconde'],
    glyph: '<path d="M55 8C22 6 8 24 14 48C38 54 58 38 55 8Z" fill="C"/><path d="M9 57L40 22M22 43V30M30 34H43" stroke="#123a1a" stroke-width="4" fill="none" stroke-linecap="round"/>' },
  mortvivant: { name: 'Mort-vivant', color: '#cfd8b0', steps: [2, 4, 6], revive: [0, 18, 32, 55],
    txt: 'La première fois qu’une unité Mort-vivant meurt, elle se relève.',
    stepTxt: ['avec 18 % de ses PV max', 'avec 32 % de ses PV max', 'avec 55 % de ses PV max'],
    glyph: '<path d="M32 6C14 6 7 18 9 31C10 38 15 41 18 43V54H46V43C49 41 54 38 55 31C57 18 50 6 32 6Z" fill="C"/><circle cx="22" cy="29" r="7" fill="#20261a"/><circle cx="42" cy="29" r="7" fill="#20261a"/><path d="M32 35l-4 7h8ZM26 54V47M32 54V47M38 54V47" stroke="#20261a" stroke-width="3" fill="#20261a"/>' },
  draconique: { name: 'Draconique', color: '#ff7d8c', steps: [2, 3], hp: [0, 150, 350], ap: [0, 15, 35], ad: [0, 15, 35],
    txt: 'Le sang des dragons renforce les unités Draconique dans tous les domaines.',
    stepTxt: ['+150 PV, +15 de puissance, +15 % d’attaque', '+350 PV, +35 de puissance, +35 % d’attaque'],
    glyph: '<path d="M6 32C16 14 48 14 58 32C48 50 16 50 6 32Z" fill="C"/><path d="M32 17C39 26 39 38 32 47C25 38 25 26 32 17Z" fill="#2a0810"/><path d="M8 17L18 22M56 17L46 22M32 5V13" stroke="C" stroke-width="5" stroke-linecap="round"/>' },
  celeste: { name: 'Céleste', color: '#ffe07a', steps: [2, 3], as: [0, 8, 18],
    txt: 'Les astres guident TOUTE ton équipe : vitesse d’attaque bonus.',
    stepTxt: ['+8 % de vitesse d’attaque', '+18 % de vitesse d’attaque'],
    glyph: '<circle cx="32" cy="32" r="13" fill="C"/><path d="M32 4V13M32 51V60M4 32H13M51 32H60M12 12L19 19M45 45L52 52M52 12L45 19M19 45L12 52" stroke="C" stroke-width="6" stroke-linecap="round"/>' },
  eternel: { name: 'Éternel', color: '#f0c48a', steps: [2], heal: [0, 10], mana: [0, 10],
    txt: 'Les Éternels plient le temps en faveur de TOUTE ton équipe.',
    stepTxt: ['Toutes les 6 s, ton équipe récupère 10 % de ses PV max et 10 mana'],
    glyph: '<path d="M14 6H50V12H46C46 24 37 27 37 32C37 37 46 40 46 52H50V58H14V52H18C18 40 27 37 27 32C27 27 18 24 18 12H14Z" fill="C"/><path d="M24 18H40C38 24 33 26 32 31C31 26 26 24 24 18ZM23 52C24 45 30 45 32 40C34 45 40 45 41 52Z" fill="#6b3f12"/>' },
  rempart: { name: 'Rempart', color: '#b9c6d2', steps: [2, 4, 6, 8], res: [0, 18, 40, 80, 220],
    txt: 'Les unités Rempart gagnent de l’armure et de la résistance magique.',
    stepTxt: ['+18 d’armure et de résistance', '+40 d’armure et de résistance', '+80 d’armure et de résistance', '+220 d’armure et de résistance'],
    glyph: '<path d="M32 4L56 13V30C56 45 45 55 32 60C19 55 8 45 8 30V13Z" fill="C"/><path d="M32 12V51C22 47 15 40 15 29V18Z" fill="#fff" opacity=".45"/>' },
  assassin: { name: 'Assassin', color: '#f08abb', steps: [2, 4, 6], crit: [0, 10, 25, 45], critDmg: [0, 15, 35, 70],
    txt: 'Au début du combat, les Assassins bondissent derrière les lignes ennemies. Coups critiques plus fréquents et plus forts, et leurs sorts peuvent aussi en faire.',
    stepTxt: ['+10 % de chances, +15 % de dégâts critiques', '+25 % de chances, +35 % de dégâts critiques', '+45 % de chances, +70 % de dégâts critiques'],
    glyph: '<path d="M55 5L50 25L30 43L21 34L39 14Z" fill="C"/><path d="M55 5L25 39L21 34L39 14Z" fill="#fff" opacity=".45"/><path d="M14 33L31 50M22 42L8 56" stroke="C" stroke-width="7" stroke-linecap="round"/>' },
  tireur: { name: 'Tireur', color: '#f2bd62', steps: [2, 4, 6], ad: [0, 40, 95, 180],
    txt: 'Les Tireurs gagnent de l’attaque.',
    stepTxt: ['+40 % d’attaque', '+95 % d’attaque', '+180 % d’attaque'],
    glyph: '<circle cx="32" cy="32" r="19" fill="none" stroke="C" stroke-width="6"/><circle cx="32" cy="32" r="5" fill="C"/><path d="M32 3V19M32 45V61M3 32H19M45 32H61" stroke="C" stroke-width="5" stroke-linecap="round"/>' },
  guerrier: { name: 'Guerrier', color: '#eb9678', steps: [2, 4, 6], rage: [0, 6, 13, 24],
    txt: 'Chaque attaque d’un Guerrier augmente sa vitesse d’attaque jusqu’à la fin du combat (10 fois au maximum).',
    stepTxt: ['+6 % par attaque', '+13 % par attaque', '+24 % par attaque'],
    glyph: '<path d="M12 8L44 46M52 8L20 46" stroke="C" stroke-width="8" stroke-linecap="round"/><path d="M12 46L24 56M52 46L40 56" stroke="C" stroke-width="6" stroke-linecap="round"/><path d="M18 50L11 58M46 50L53 58" stroke="#fff" stroke-width="6" stroke-linecap="round"/>' },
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
  // Rares (carrousel et monstres) : servent à fabriquer les emblèmes
  spatule: { name: 'Spatule', rare: true, s: {}, txt: 'Combine-la avec un composant pour créer un Emblème : l’unité gagne une famille en plus.' },
  poele: { name: 'Poêle à Frire', rare: true, s: {}, txt: 'Combine-la avec un composant pour créer un Emblème : l’unité gagne une famille en plus.' },
};
const C = (a, b, name, txt, extra) => [a + '+' + b, { name, txt, from: [a, b], extra: extra || {} }];
// Emblème : donne une famille à l'unité qui le porte
const E = (a, b, trait) => [a + '+' + b, { name: 'Emblème ' + TRAITS[trait].name, txt: `L’unité devient aussi ${TRAITS[trait].name}.`, from: [a, b], extra: {}, trait }];
const K = (a, b) => [a + '+' + b, { name: 'Couronne du Tacticien', txt: 'Tant que tu la possèdes, tu peux placer 1 unité de plus sur le terrain.', from: [a, b], extra: { hp: 200 }, crown: true }];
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
  E('epee', 'spatule', 'mortvivant'), E('arc', 'spatule', 'ombre'), E('baguette', 'spatule', 'braise'), E('larme', 'spatule', 'givre'), E('armure', 'spatule', 'poison'), E('ceinture', 'spatule', 'sylvestre'),
  E('epee', 'poele', 'guerrier'), E('arc', 'poele', 'tireur'), E('baguette', 'poele', 'magicien'), E('larme', 'poele', 'draconique'), E('armure', 'poele', 'rempart'), E('ceinture', 'poele', 'assassin'),
  K('spatule', 'spatule'), K('spatule', 'poele'), K('poele', 'poele'),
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
  planTime: 32, firstPlanTime: 25, draftStep: 4, draftLast: 8, resultTime: 4, augTime: 25, // augTime : temps ajouté quand il faut choisir une optimisation
  rareChance: 0.07, // chance qu'un objet de monstre soit une spatule ou une poêle (à partir de l'étape 2)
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
export const interestOf = (gold, max = 5) => Math.min(max, Math.floor(gold / 10));
export const streakGold = (s) => { s = Math.abs(s); return s >= 5 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0; };

// Familles d'une unité : les siennes + celles de ses emblèmes
export const unitTraits = (u) => (UNITS[u.id] ? [...new Set([...UNITS[u.id].traits, ...(u.items || []).map((i) => COMBOS[i]?.trait).filter(Boolean)])] : []);
// Familles actives d'un groupe d'unités : { poison: {n, lvl}, ... } (lvl = palier atteint, 0 = aucun)
export function traitsOf(units) {
  const out = {}, sets = {};
  for (const u of units) for (const t of unitTraits(u)) (sets[t] ??= new Set()).add(u.id); // les doublons ne comptent qu'une fois
  for (const t in TRAITS) { const n = sets[t]?.size || 0; out[t] = { n, lvl: TRAITS[t].steps.filter((s) => n >= s).length }; }
  return out;
}
/** Bonus fixes donnés par les familles à une unité (list : ses familles, tr : résultat de traitsOf) */
export function traitBonus(list, tr) {
  const v = (t, k) => (list.includes(t) ? TRAITS[t][k][tr[t].lvl] : 0);
  return { ap: v('magicien', 'ap') + v('draconique', 'ap'), hp: v('sylvestre', 'hp') + v('draconique', 'hp'), armor: v('rempart', 'res'), mr: v('rempart', 'res'),
    ad: v('tireur', 'ad') + v('draconique', 'ad'), as: TRAITS.celeste.as[tr.celeste.lvl] };
}
// Images : les unités dessinées par tools/make_skins.mjs et les icônes sont fournies par server/placeholders.js
export const unitImg = (id) => (UNITS[id].color ? `/img/gen/unit-${id}.webp` : `/img/units/${id}.webp`);
export const cardImg = (id) => (UNITS[id].color ? `/img/gen/card-${id}.webp` : `/img/cards/${id}.webp`);
export const traitImg = (t) => (TRAITS[t].glyph ? `/img/gen/trait-${t}.svg` : `/img/trait-${t}.webp`);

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
