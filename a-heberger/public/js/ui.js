// Interface autour du plateau : boutique, joueurs, familles, fiches, carrousel, écrans.
import { UNITS, MOBS, TRAITS, RULES, COMPONENTS, COMBOS, GAME_NAME, STAR_HP, STAR_AD, isComponent, itemInfo, itemStats, traitsOf, sellValue, roundType, roundsIn, monstersFor, interestOf, unitTraits, traitBonus, unitImg, cardImg, traitImg } from '/shared/data.js';
import { AUGMENTS, TIERS, AUG_ROUNDS, augImg, augStats } from '/shared/augments.js';
import { S, send, view, self } from './main.js';
import { play, isMuted, toggleMute } from './audio.js';

const ui = document.getElementById('ui');
/** el('div.classe', { attributs }, enfants...) : le texte est toujours ajouté sans HTML */
function el(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), [t, id] = name.split('#'), e = document.createElement(t);
  if (id) e.id = id;
  if (cls.length) e.className = cls.join(' ');
  for (const k in props || {}) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
const pic = (src, cls) => el('img' + (cls ? '.' + cls : ''), { src, alt: '', draggable: 'false' });
const coin = () => el('i.coin');
const itemEl = (id, cls = '') => { const em = COMBOS[id]?.trait; return el('span.item' + (isComponent(id) ? '' : '.full') + (em ? '.emb' : '') + cls, { 'data-item': id }, em ? pic(traitImg(em)) : (isComponent(id) ? [id] : COMBOS[id].from).map((c) => pic(`/img/items/${c}.svg`))); };
const stars = (n) => el('span.stars.s' + n, {}, '★'.repeat(n));
const face = (p, cls = '') => { const s = el('span.face' + cls, {}, p.bot ? pic('/img/trait-' + (p.id.slice(3) % 2 ? 'magicien' : 'poison') + '.webp') : (p.name[0] || '?').toUpperCase());
  if (p.avatar) { const i = pic(p.avatar); i.onload = () => s.replaceChildren(i); } return s; };

const box = {};
for (const k of ['top', 'traits', 'meter', 'players', 'shop', 'side', 'info', 'draft', 'banner', 'augs', 'toasts', 'screen', 'tip']) ui.append((box[k] = el('div', { id: k })));
const keys = {};
/** Ne reconstruit une zone que si ses données ont changé (sinon les clics se perdent) */
function zone(name, data, build) {
  const k = JSON.stringify(data) ?? '';
  if (keys[name] === k) return;
  keys[name] = k;
  const c = data === null ? [] : build();
  box[name].replaceChildren(...[c].flat(4).filter(Boolean));
  box[name].classList.toggle('on', data !== null);
}

export const act = {
  reroll: () => { if (S.me?.free || S.me?.gold >= RULES.reroll) play('roll'); send({ t: 'reroll' }); },
  xp: () => { if (S.me?.gold >= RULES.xpCost) play('click'); send({ t: 'xp' }); },
  buy: (i) => { const id = S.me.shop[i]; if (id && S.me.gold >= UNITS[id].cost) play('buy'); send({ t: 'buy', i }); },
};

// ── Textes des capacités, avec les valeurs selon les étoiles ──
function abilityText(id, star, ap = 100) {
  const a = (UNITS[id] || MOBS[id]).ability, out = [];
  let i = 0;
  for (const m of a.txt.matchAll(/\{(\w+)(\*?)\}/g)) {
    out.push(a.txt.slice(i, m.index)); i = m.index + m[0].length;
    const v = a.v[m[1]], f = (n) => String(m[2] ? Math.round((n * ap) / 100) : n).replace('.', ',');
    const one = v.every((x) => x === v[0]);
    out.push(el('b' + (m[2] ? '.mag' : ''), {}, star ? f(v[star - 1]) : one ? f(v[0]) : v.map(f).join('/')));
  }
  out.push(a.txt.slice(i));
  return out;
}
const STAT = { ad: ['attaque', '%'], as: ['vitesse d’attaque', '%'], ap: ['puissance', ''], mana: ['mana de départ', ''], armor: ['armure', ''], mr: ['résistance magique', ''], hp: ['PV', ''], range: ['portée', ''] };
const statText = (id) => Object.entries(itemStats(id)).map(([k, v]) => `+${v}${STAT[k][1] ? ' ' + STAT[k][1] : ''} ${STAT[k][0]}`).join(', ');

function unitCard(id, { star = 0, items = [], live, unit, mob, tip } = {}) {
  const u = live?.def || UNITS[id] || MOBS[id], s = (star || 1) - 1;
  const st = { hp: 0, ad: 0, as: 0, ap: 0, armor: 0, mr: 0, mana: 0, range: 0 };
  items.forEach((i) => { const x = itemStats(i); for (const k in x) st[k] += x[k]; });
  let hpPct = 0;
  const own = live ? live.traits : unitTraits({ id, items }), mob0 = !UNITS[id];
  if (star && unit && !live && !mob0 && S.viewed) { const b = traitBonus(own, traitsOf(S.viewed.board)); for (const k in b) st[k] += b[k];
    if (S.viewed.augs?.length) { const g = augStats(S.viewed.augs, u, unit.r, Object.values(traitsOf(S.viewed.board)).filter((t) => t.lvl).length); for (const k in st) st[k] += g[k] || 0; hpPct = g.hpPct; }
  }
  const ap = live ? Math.round(live.ap) : 100 + st.ap;
  const hp = Math.round((u.hp * STAR_HP[s] * (mob?.hpMul || 1) + st.hp) * (1 + hpPct / 100)), ad = Math.round((live ? live.baseAd : u.ad * STAR_AD[s] * (mob?.adMul || 1)) * (1 + (live ? live.adPct : st.ad) / 100));
  const row = (n, v) => el('span', {}, el('em', {}, n), el('b', {}, v));
  const mine = !tip && unit && S.viewed?.id === S.you && self()?.alive && !live && !(S.phase === 'combat' && self().board.some((x) => x.uid === unit.uid));
  const monster = !UNITS[id];
  return el('div.card.c' + u.cost + (tip ? '.small' : ''), {},
    el('div.art' + (monster ? '.mob' : ''), { style: `background-image:url(${MOBS[id] ? `/img/monstres/${id}.svg` : cardImg(monster ? 'reine' : id)})` }, monster ? null : el('span.cost', {}, coin(), u.cost), star && !monster ? stars(star) : null),
    el('h3', {}, u.name),
    el('p.tags', {}, (live ? own : mob0 ? [] : own).map((t) => el('span', { style: `color:${TRAITS[t].color}` }, pic(traitImg(t)), TRAITS[t].name)), el('span.role', {}, u.role)),
    el('div.stats', {}, row('PV', live ? `${Math.max(0, Math.ceil(live.hp))}/${live.maxHp}` : hp), row('Attaque', ad), row('Vitesse', (live && S.fight ? S.fight.sim.as(live) : u.as * (1 + st.as / 100)).toFixed(2).replace('.', ',')), row('Puissance', ap), row('Armure', live ? live.armor : u.armor + st.armor), row('Rés. mag.', live ? live.mr : u.mr + st.mr), row('Portée', live ? live.range : u.range + st.range), u.mana[1] ? row('Mana', live ? `${Math.floor(live.mana)}/${live.maxMana}` : `${u.mana[0] + st.mana}/${u.mana[1]}`) : null),
    u.ability && u.mana[1] ? el('div.ability', {}, el('h4', {}, 'Sort : ' + u.ability.name), el('p', {}, abilityText(id, star, ap))) : null,
    items.map((i) => el('div.irow', {}, itemEl(i), el('p', {}, el('b', {}, itemInfo(i).name), ' ', itemInfo(i).txt || statText(i)))),
    mine ? el('button.sell', { onclick: () => { send({ t: 'sell', uid: unit.uid }); play('sell'); S.info = null; S.selected = null; render(); } }, 'Vendre ', coin(), sellValue(unit)) : null);
}
const augTip = (id) => { const a = AUGMENTS[id], T = TIERS[a.tier]; return el('div.card.itemcard', {}, el('div.irow.head', {}, pic(augImg(id), 'augic'), el('h3', {}, a.name)), el('p', {}, a.txt), el('p', { style: `color:${T.color}` }, 'Optimisation ' + T.name)); };
function itemTip(id, stock) {
  const c = itemInfo(id);
  return el('div.card.itemcard', {}, el('div.irow.head', {}, itemEl(id, '.xl'), el('h3', {}, c.name)), statText(id) ? el('p.st', {}, statText(id)) : null, c.txt ? el('p', {}, c.txt) : null, c.trait ? [el('p', {}, TRAITS[c.trait].txt), el('p.hint', {}, `Impossible sur une unité déjà ${TRAITS[c.trait].name}.`)] : null,
    isComponent(id) ? el('p.hint', {}, (c.rare ? '' : 'Composant : mets-en 2 sur la même unité pour créer un objet puissant.') + (stock ? ' Clique dessus pour voir les recettes.' : ''))
      : stock ? el('p.hint', {}, 'Glisse-le sur une unité.') : null);
}
let tipKey = null, tipAt = null;
/** Description au survol de la souris ; t vient de hovered() dans main.js */
export function tip(t) {
  const i = S.info;
  if (t && i && !S.drag?.active && ((t.mine && i.unit?.uid === t.mine.uid) || (t.live && i.live === t.live) || (t.item && i.item === t.item) || (t.unit && i.id === t.unit))) t = null; // déjà ouvert à droite
  const u = t?.mine, l = t?.live;
  zone('tip', t ? [t.key, t.has, t.item, t.aug, u && [u.star, u.items, S.viewed && traitsOf(S.viewed.board)], l && [Math.ceil(l.hp), Math.floor(l.mana), Math.round(l.ap), Math.round(l.adPct), l.items]] : null, () =>
    t.chest ? el('div.card.itemcard', {}, el('h3', {}, `Coffre de ${t.chest * 10} or`), el('p', {}, t.chest <= t.has ? '+1 or au début de chaque manche tant que ce coffre reste là.' : `Apparaît avec ${t.chest * 10} or en réserve et rapporte +1 or par manche.`), el('p.st', {}, `Intérêts actuels : +${t.has} or par manche (5 au maximum)`))
      : t.aug ? augTip(t.aug) : t.item ? itemTip(t.item, t.stock)
        : u ? unitCard(u.id, { star: u.star, items: u.items, unit: u, tip: true })
          : l ? unitCard(l.id, { star: l.star, items: l.items, live: l, unit: l, tip: true })
            : t.mob ? unitCard(t.mob.id, { star: 1, mob: t.mob, tip: true })
              : unitCard(t.unit, { star: t.star, tip: true }));
  if (!t) { tipKey = null; return; }
  if (tipKey !== t.key) { tipKey = t.key; tipAt = t.box; } // reste en place même si l'unité bouge
  const e = box.tip, w = e.offsetWidth, h = e.offsetHeight, b = tipAt, clamp = (v, m) => Math.max(8, Math.min(m, v));
  let x = b.r + 12, y = (b.t + b.b) / 2 - h / 2;
  if (b.t > 650 && !t.mine) { x = (b.l + b.r) / 2 - w / 2; y = b.t - h - 10; } else if (x + w > 1336) x = b.l - w - 12;
  e.style.left = clamp(x, 1336 - w) + 'px'; e.style.top = clamp(y, 808 - h) + 'px';
}
function itemCard(id) {
  const c = itemInfo(id);
  return el('div.card.itemcard', {}, el('div.irow.head', {}, itemEl(id, '.xl'), el('h3', {}, c.name)), statText(id) ? el('p.st', {}, statText(id)) : null, c.txt ? el('p', {}, c.txt) : null,
    isComponent(id) ? [el('h4', {}, 'Se combine avec'), Object.entries(COMBOS).filter(([, x]) => x.from.includes(id)).map(([k, x]) => { const o = x.from[0] === id ? x.from[1] : x.from[0]; return el('div.irow', {}, itemEl(o), el('i.arrow', {}, '→'), itemEl(k), el('p', {}, el('b', {}, x.name), ' ', x.txt)); })]
      : el('p.hint', {}, 'Glisse-le sur une unité.'));
}

// ── Rendu ──
export function render() {
  if (!S.phase) return;
  document.body.dataset.phase = S.phase;
  const lobby = S.phase === 'lobby', end = S.phase === 'end', me = self();
  box.screen.classList.remove('load');
  if (lobby) { lobbyScreen(); for (const k of ['top', 'traits', 'meter', 'players', 'shop', 'side', 'info', 'draft', 'banner', 'augs']) zone(k, null); return; }
  if (end) endScreen(); else zone('screen', null);
  topBar(); playersList(); traitsPanel(); shopPanel(me); draftPanel(me); bannerPanel(); augPanel(me);
  zone('side', me?.alive && !end ? [S.phase, me.ready] : null, () => [
    el('div.clock', {}, el('b#sec', {}, ''), el('span', {}, { plan: 'Préparation', combat: 'Combat', draft: 'Carrousel', result: 'Résultat' }[S.phase])),
    S.phase === 'plan' ? el('button.ready' + (me.ready ? '.on' : ''), { onclick: () => { play('click'); send({ t: 'ready' }); } }, me.ready ? 'Prêt ✓' : 'Je suis prêt') : null]);
  const i = S.info;
  let cur = i?.unit && !i.live ? S.viewed && ([...S.viewed.board, ...S.viewed.bench].find((u) => u?.uid === i.unit.uid)) : i?.unit;
  if (i?.unit && !cur) S.info = null;
  if (S.drag?.active) cur = null;
  zone('info', S.info && !S.drag?.active ? [i.id, i.item, cur && [cur.id, cur.star, cur.items, cur.uid, i.live && Math.floor(performance.now() / 400)], S.phase, S.you === S.viewed?.id, S.viewed && traitsOf(S.viewed.board)] : null, () => [
    el('button.x', { onclick: () => { S.info = null; S.selected = null; render(); }, 'aria-label': 'Fermer' }, '×'),
    i.item ? itemCard(i.item) : i.id ? unitCard(i.id) : unitCard(cur.id, { star: cur.star, items: cur.items, live: i.live, unit: cur })]);
}

function topBar() {
  const n = roundsIn(S.stage), ICON = { draft: '◎', pve: '☠', pvp: '⚔' };
  zone('top', [S.stage, S.round, S.phase, S.off], () => [
    el('div.round', {}, el('b', {}, `${S.stage}-${S.round}`),
      el('div.pips', {}, Array.from({ length: n }, (_, i) => el('span' + (i + 1 === S.round ? '.now' : i + 1 < S.round ? '.past' : '') + (AUG_ROUNDS.includes(S.stage + '-' + (i + 1)) ? '.aug' : ''), { title: (AUG_ROUNDS.includes(S.stage + '-' + (i + 1)) ? 'Optimisation + ' : '') + { draft: 'Carrousel', pve: 'Monstres', pvp: 'Duel' }[roundType(S.stage, i + 1)] }, ICON[roundType(S.stage, i + 1)])))),
    el('div.timer', {}, el('i#bar')),
    S.off ? el('div.off', {}, 'Connexion perdue, nouvelle tentative…') : null]);
}

function playersList() {
  const list = S.players.slice().sort((a, b) => (a.alive ? 0 : a.place) - (b.alive ? 0 : b.place) || b.hp - a.hp);
  const F = S.fights?.fights.find((f) => f.a === S.you || (f.b === S.you && !f.ghost)), foe = F && (F.a === S.you ? F.b : F.a);
  zone('players', [list.map((p) => [p.id, p.name, p.hp, p.level, p.streak, p.alive, p.place, p.ready, p.connected, p.note]), S.viewed?.id, foe, S.phase], () => [
    list.map((p) => el('button.pl' + (p.id === S.you ? '.me' : '') + (p.alive ? '' : '.dead') + (p.id === S.viewed?.id ? '.view' : '') + (p.id === foe ? '.foe' : ''), { onclick: () => { play('click'); view(p.id); }, title: 'Voir le plateau de ' + p.name },
      face(p), el('span.nm', {}, el('b', {}, p.name), el('span.hpbar', {}, el('i', { style: `width:${p.hp}%` }))),
      el('span.hp', {}, p.alive ? p.hp : p.place + 'e', p.note?.dmg && S.phase === 'result' ? el('em', {}, '−' + p.note.dmg) : null),
      p.alive ? el('span.lv', {}, p.level) : null,
      Math.abs(p.streak) >= 2 && p.alive ? el('span.streak' + (p.streak < 0 ? '.l' : ''), { title: `Série de ${Math.abs(p.streak)} ${p.streak > 0 ? 'victoires' : 'défaites'}` }, Math.abs(p.streak)) : null,
      S.phase === 'plan' && p.ready ? el('span.rdy', {}, '✓') : null)),
    el('div.tools', {}, el('button', { onclick: () => openBook() }, 'Grimoire'), el('button', { onclick: (e) => { e.currentTarget.textContent = toggleMute() ? 'Son coupé' : 'Son activé'; } }, isMuted() ? 'Son coupé' : 'Son activé'))]);
}

function familyTip(id, lvl, board) {
  const T = TRAITS[id];
  return [el('h4', { style: `color:${T.color}` }, T.name), el('p', {}, T.txt), T.steps.map((s, i) => el('p' + (i + 1 === lvl ? '.on' : '.off'), {}, el('b', {}, `(${s}) `), T.stepTxt[i])),
    el('div.mini', {}, Object.values(UNITS).filter((u) => u.traits.includes(id)).sort((x, y) => x.cost - y.cost).map((u) => el('span.c' + u.cost + (board && !board.some((x) => x.id === u.id) ? '.no' : ''), { 'data-unit': board ? null : u.id, style: `background-image:url(${cardImg(u.id)})` })))];
}
const MAX_FAMILIES = 11;
function traitsPanel() {
  const p = S.viewed;
  const tr = p ? traitsOf(p.board) : {};
  zone('traits', p ? [p.id, p.name, tr, p.board.map((u) => u.id), p.cap, p.augs, p.id === S.you] : null, () => {
    const list = Object.entries(tr).filter(([, t]) => t.n).sort((a, b) => b[1].lvl - a[1].lvl || b[1].n - a[1].n);
    return [
      p.id !== S.you ? el('div.watch', {}, 'Tu regardes ', el('b', {}, p.name), S.players.some((x) => x.id === S.you) ? el('button', { onclick: () => view(S.you) }, 'Revenir') : null) : null,
      el('div.count' + (p.board.length < p.cap ? '.low' : ''), {}, 'Terrain ', el('b', {}, `${p.board.length}/${p.cap}`)),
      p.augs?.length ? el('div.myaugs', {}, p.augs.map((a) => el('span', { 'data-aug': a, tabindex: 0 }, pic(augImg(a))))) : null,
      list.slice(0, MAX_FAMILIES).map(([id, t]) => { const T = TRAITS[id], rank = !t.lvl ? 0 : t.lvl === T.steps.length ? 4 : Math.min(3, t.lvl); // 4 : dernier palier atteint
        return el('div.trait.l' + rank, { tabindex: 0 }, el('span.ic', {}, pic(traitImg(id))), el('span', {}, el('b', {}, T.name), el('span.steps', {}, T.steps.map((s, i) => el('i' + (i + 1 === t.lvl ? '.on' : ''), {}, s)))), el('strong', {}, t.n),
          el('div.tip', {}, familyTip(id, t.lvl, p.board))); }),
      list.length > MAX_FAMILIES ? el('div.more', {}, `+ ${list.length - MAX_FAMILIES} autres familles`) : null];
  });
}

function shopPanel(me) {
  const m = S.me, d = S.drag;
  if (!me?.alive || !m || S.phase === 'end') { zone('shop', null); return; }
  const owned = {};
  [...me.board, ...me.bench].forEach((u) => { if (u && u.star < 3) owned[u.id] = (owned[u.id] || 0) + (u.star === 1 ? 1 : 0); });
  const selling = d?.active && d.uid ? sellValue(d.unit) : null;
  zone('shop', [m.free, m.interestMax, m.xpGain, m.gold, m.xp, m.xpNext, m.shop, m.locked, me.level, me.streak, owned, selling], () => [
    el('div.bar', {},
      el('div.lvl', {}, 'Niveau ', el('b', {}, me.level), me.level < RULES.maxLevel ? el('span.xp', {}, el('i', { style: `width:${(100 * m.xp) / m.xpNext}%` }), el('em', {}, `${m.xp}/${m.xpNext}`)) : el('em', {}, ' max')),
      el('div.odds', { title: 'Chances de chaque coût en boutique' }, RULES.odds[me.level].map((o, i) => el('span.c' + (i + 1), {}, o + ' %'))),
      el('div.gold', {}, coin(), el('b', {}, m.gold), el('em', { title: `Intérêts : +1 or par tranche de 10 (${m.interestMax} max)` }, `+${interestOf(m.gold, m.interestMax)} intérêts`)),
      el('button.lock' + (m.locked ? '.on' : ''), { onclick: () => { play('click'); send({ t: 'lock' }); }, title: 'Garder cette boutique pour la manche suivante' }, m.locked ? 'Verrouillée' : 'Verrouiller')),
    el('div.row', {},
      el('div.btns', {},
        el('button.bxp', { onclick: act.xp, disabled: m.gold < RULES.xpCost || me.level >= RULES.maxLevel }, el('span', { title: `+${m.xpGain} XP` }, 'Acheter XP', el('kbd', {}, 'F')), el('b', {}, coin(), RULES.xpCost)),
        el('button.brr', { onclick: act.reroll, disabled: !m.free && m.gold < RULES.reroll }, el('span', {}, 'Relancer', el('kbd', {}, 'D')), m.free ? el('b.free', { title: 'Relances gratuites' }, `×${m.free}`) : el('b', {}, coin(), RULES.reroll))),
      m.shop.map((id, i) => {
        if (!id) return el('div.sc.empty');
        const u = UNITS[id], n = owned[id] || 0;
        return el('div.sc.c' + u.cost + (m.gold < u.cost ? '.poor' : '') + (n >= 2 ? '.up' : n ? '.own' : ''), { 'data-unit': id },
          el('button.buy', { onclick: () => act.buy(i), 'aria-label': `Acheter ${u.name}, ${u.cost} or`, style: `background-image:url(${cardImg(id)})` },
            el('span.tr', {}, u.traits.map((t) => el('span', {}, pic(traitImg(t)), TRAITS[t].name))),
            n >= 2 ? el('span.mk', {}, '★★ !') : n ? el('span.mk', {}, '★'.repeat(n)) : null,
            el('span.foot', {}, el('b' + (u.name.length > 18 ? '.long' : ''), {}, u.name), el('span', {}, coin(), u.cost))),
          el('button.i', { onclick: () => { S.info = S.info?.id === id ? null : { id }; play('click'); render(); }, 'aria-label': 'Détails de ' + u.name }, 'i'));
      })),
    selling !== null ? el('div.sellzone', {}, 'Vendre pour ', coin(), el('b', {}, selling)) : null]);
}
export const sellHover = (on) => box.shop.querySelector('.sellzone')?.classList.toggle('hot', on);

function draftPanel(me) {
  const d = S.draft;
  zone('draft', S.phase === 'draft' && d ? d.offers.concat(d.order, d.released) : null, () => {
    const pos = d.order.indexOf(S.you), got = d.offers.some((o) => o.by === S.you), can = me?.alive && pos >= 0 && pos < d.released && !got;
    const n = d.offers.length;
    return [el('div.mid', {}, el('h2', {}, can ? 'À toi de choisir !' : got ? 'Bien joué' : 'Carrousel'),
      el('p', {}, can ? 'Prends une unité et son objet.' : got ? 'Les autres finissent de choisir.' : pos < 0 ? 'Les joueurs choisissent.' : `Tu choisis en ${pos < 2 ? '1er' : Math.floor(pos / 2) + 1 + 'e'} groupe. Les moins en vie passent d’abord.`),
      el('div.ord', {}, d.order.map((id, i) => { const p = S.players.find((x) => x.id === id); return el('span' + (d.offers.some((o) => o.by === id) ? '.ok' : i < d.released ? '.go' : ''), { title: p.name }, face(p)); }))),
    d.offers.map((o, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2, u = UNITS[o.id], by = S.players.find((p) => p.id === o.by);
      return el('button.of.c' + u.cost + (o.by ? '.taken' : can ? '.can' : ''), { 'data-unit': o.id, style: `left:${672 + Math.cos(a) * 345}px;top:${352 + Math.sin(a) * 205}px`, onclick: () => { if (can && !o.by) { play('buy'); send({ t: 'pick', i }); } else { S.info = { id: o.id }; render(); } } },
        el('span.pic', { style: `background-image:url(${cardImg(o.id)})` }), el('b', {}, u.name), itemEl(o.item), by ? el('span.by', {}, face(by)) : null);
    })];
  });
}

// ── Choix d'une optimisation ──
let augHidden = false;
function augPanel(me) {
  const c = me?.alive && S.phase === 'plan' ? S.me?.choice : null;
  if (!c) augHidden = false;
  zone('augs', c ? [c, augHidden] : null, () => {
    const T = TIERS[c.tier];
    const toggle = el('button.augtoggle', { onclick: () => { augHidden = !augHidden; play('click'); render(); } }, augHidden ? 'Choisir mon optimisation' : 'Voir le terrain');
    if (augHidden) return toggle;
    return [el('div.augbg'), el('div.augbox.' + c.tier, {}, el('h2', {}, 'Choisis une optimisation'), el('p.augtier', {}, 'Palier ' + T.name),
      el('div.augrow', {}, c.opts.map((id, i) => { const a = AUGMENTS[id]; return el('div.augcol', {},
        el('button.augcard', { onclick: () => { play('buy'); send({ t: 'aug', i }); } }, pic(augImg(id)), el('h3', {}, a.name), el('p', {}, a.txt)),
        el('button.augroll', { disabled: c.used[i], onclick: () => { play('roll'); send({ t: 'augroll', i }); } }, c.used[i] ? 'Déjà relancée' : 'Changer celle-ci')); })), toggle)];
  });
}

function bannerPanel() {
  const f = S.fights?.fights.find((x) => x.a === S.viewed?.id || (x.b === S.viewed?.id && !x.ghost));
  const note = S.phase === 'result' && S.viewed?.note;
  const soon = !f && S.phase === 'plan' && S.type === 'pve';
  zone('banner', soon ? ['pve', S.stage, S.round] : f ? [f.a, f.b, S.viewed.id, note] : null, () => {
    if (soon) return el('div.vs.pve', {}, 'Manche de monstres : ', el('b', {}, monstersFor(S.stage, S.round).name), el('span', {}, 'Bats-les pour tenter de gagner des objets'));
    const opp = f.b === null ? null : S.players.find((p) => p.id === (f.a === S.viewed.id ? f.b : f.a));
    return [el('div.vs' + (f.b === null ? '.pve' : ''), {}, 'contre ', el('b', {}, opp ? opp.name + (f.ghost ? ' (fantôme)' : '') : monstersFor(S.stage, S.round).name)),
      note ? el('div.res' + (note.won ? '.w' : '.l'), {}, el('h2', {}, note.won ? 'Victoire' : 'Défaite'), note.dmg ? el('p', {}, `−${note.dmg} PV`) : null,
        note.gold || note.items?.length ? el('p.loot', {}, note.gold ? [coin(), '+' + note.gold] : null, (note.items || []).map((i) => itemEl(i))) : null,
        note.items && !note.items.length ? el('p.none', {}, 'Pas d’objet cette fois') : null) : null];
  });
}

export function phaseChanged(was) {
  if (S.phase === 'result' || (S.phase === 'end' && was === 'combat')) { const n = self()?.note; if (n) play(n.won ? 'win' : 'lose'); }
  if (S.phase === 'plan' && S.me?.income && self()?.alive && was !== 'lobby') { const i = S.me.income; toast(`+${i.base + i.interest + i.streak} or (revenu ${i.base}${i.interest ? `, intérêts ${i.interest}` : ''}${i.streak ? `, série ${i.streak}` : ''})`); }
  if (S.info?.live || S.info?.id) S.info = null;
}

let lastSec = -1; // dernière seconde affichée
export function tick() {
  if (!S.phase || ['lobby', 'end'].includes(S.phase)) return;
  const left = Math.max(0, S.deadline - performance.now()), sec = Math.ceil(left / 1000);
  const b = document.getElementById('bar'), s = document.getElementById('sec');
  if (b) { b.style.width = (S.phase === 'result' ? 0 : Math.min(100, (100 * left) / S.total)) + '%'; b.classList.toggle('hot', S.phase === 'plan' && sec <= 5); }
  if (s) s.textContent = S.phase === 'result' ? '' : sec;
  if (sec !== lastSec) { lastSec = sec; if (S.phase === 'plan' && sec <= 5 && sec > 0) play('tick'); }
  if (S.info?.live) render();
  // Dégâts de l'équipe regardée
  const F = S.fight;
  if (!F) { zone('meter', null); return; }
  const l = F.sim.units.filter((u) => F.side(u) === 0 && u.dmg > 0), by = {};
  l.forEach((u) => { const k = u.summon ? (u.ghost ? 'illusionniste' : 'reine') : u.id + u.key; (by[k] ??= { id: u.summon ? (u.ghost ? 'illusionniste' : 'reine') : u.id, n: 0 }).n += u.dmg; });
  const top = Object.values(by).sort((a, c) => c.n - a.n).slice(0, 4), mx = top[0]?.n || 1;
  zone('meter', top.length ? top.map((x) => [x.id, Math.round(x.n / 10)]) : null, () => [el('h4', {}, 'Dégâts'), top.map((x) => el('div', {}, el('span', { 'data-unit': x.id, style: `background-image:url(${cardImg(x.id)})` }), el('i', { style: `width:${(90 * x.n) / mx}px` }), el('b', {}, Math.round(x.n))))]);
}

export function toast(msg, cls = '') {
  const t = el('div.toast' + (cls ? '.' + cls : ''), {}, msg);
  box.toasts.append(t); while (box.toasts.children.length > 3) box.toasts.firstChild.remove();
  setTimeout(() => t.remove(), 2800);
}

// ── Écrans ──
export function loading(msg, k) { box.screen.className = 'on load'; keys.screen = null; box.screen.replaceChildren(el('h1', {}, GAME_NAME), el('div.prog', {}, el('i', { style: `width:${k * 100}%` })), el('p', {}, msg)); }
export function fatal(msg) { box.screen.className = 'on load'; keys.screen = null; box.screen.replaceChildren(el('h1', {}, GAME_NAME), el('p', {}, msg), el('button.big', { onclick: () => location.reload() }, 'Réessayer')); }
export const askName = (def) => new Promise((ok) => {
  const i = el('input', { maxlength: 20, placeholder: 'Ton pseudo', value: def, 'aria-label': 'Ton pseudo' });
  const go = () => { const v = i.value.trim(); if (v) ok(v); else i.focus(); };
  i.addEventListener('keydown', (e) => e.key === 'Enter' && go());
  keys.screen = null; box.screen.className = 'on load';
  box.screen.replaceChildren(el('h1', {}, GAME_NAME), el('p', {}, 'Sous quel nom veux-tu jouer ?'), i, el('button.big', { onclick: go }, 'Entrer'));
  i.focus();
});
function lobbyScreen() {
  const host = S.host === S.you, n = S.players.length, inIt = self();
  box.screen.className = 'on lobby';
  zone('screen', [S.players.map((p) => [p.id, p.name, p.avatar]), S.size, S.host, S.you], () => [
    el('h1', {}, GAME_NAME),
    el('div.slots', {}, Array.from({ length: 8 }, (_, i) => { const p = S.players[i]; return el('div.slot' + (p ? '' : i < S.size ? '.bot' : '.none'), {}, p ? [face(p), el('b', {}, p.name), p.id === S.host ? el('em', {}, 'hôte') : null] : i < S.size ? el('span', {}, 'Bot') : null); })),
    host ? el('div.size', {}, 'Joueurs dans la partie', el('button', { onclick: () => send({ t: 'size', n: S.size - 1 }), disabled: S.size <= Math.max(2, n), 'aria-label': 'Moins' }, '−'), el('b', {}, S.size), el('button', { onclick: () => send({ t: 'size', n: S.size + 1 }), disabled: S.size >= 8, 'aria-label': 'Plus' }, '+')) : null,
    host ? el('button.big', { onclick: () => { play('fight'); send({ t: 'start' }); } }, 'Lancer la partie') : el('p', {}, inIt ? 'L’hôte va lancer la partie.' : 'Le salon est complet : tu regarderas la partie.'),
    el('div.how', {}, el('p', {}, el('b', {}, 'Achète'), ' des unités et pose-les sur le terrain.'), el('p', {}, el('b', {}, '3 identiques'), ' fusionnent en une version plus forte.'), el('p', {}, el('b', {}, 'Réunis une famille'), ' pour activer ses bonus.')),
    el('button.link', { onclick: openBook }, 'Voir toutes les unités et les objets')]);
}
function endScreen() {
  box.screen.className = 'on end';
  const l = S.players.slice().sort((a, b) => a.place - b.place), me = self();
  zone('screen', ['end', l.map((p) => [p.id, p.place])], () => [
    el('h1', {}, me ? (me.place === 1 ? 'Victoire !' : `${me.place}e sur ${l.length}`) : 'Partie terminée'),
    el('div.rank', {}, l.map((p) => el('div' + (p.id === S.you ? '.me' : ''), {}, el('strong', {}, p.place), face(p), el('b', {}, p.name), el('span.team', {}, (p.last || p.board).map((u) => el('i.c' + UNITS[u.id].cost, { 'data-unit': u.id, 'data-star': u.star, style: `background-image:url(${cardImg(u.id)})` })))))),
    me ? el('button.big', { onclick: () => send({ t: 'again' }) }, 'Rejouer') : null]);
}

// ── Grimoire ──
let book = null;
export function closeBook() { book?.remove(); book = null; }
function openBook() {
  closeBook(); play('click');
  const body = el('div.body'), tabs = el('div.tabs');
  const show = (k) => {
    [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.k === k));
    body.scrollTop = 0;
    const recipe = ([i, c]) => el('div.irow', {}, itemEl(i), el('p', {}, el('b', {}, c.name), ' ', c.txt, el('em', {}, ` (${c.from.map((x) => COMPONENTS[x].name).join(' + ')})`)));
    const combos = Object.entries(COMBOS), special = (c) => c.trait || c.crown;
    if (k === 'objets') body.replaceChildren(el('div.grid', {}, Object.keys(COMPONENTS).map((i) => el('div.irow', {}, itemEl(i), el('p', {}, el('b', {}, COMPONENTS[i].name), ' ', statText(i) || COMPONENTS[i].txt)))),
      el('h4', {}, 'Emblèmes et couronnes (spatule et poêle)'), el('div.grid', {}, combos.filter(([, c]) => special(c)).map(recipe)),
      el('h4', {}, 'Combinaisons'), el('div.grid', {}, combos.filter(([, c]) => !special(c)).map(recipe)));
    else if (k === 'optimisations') body.replaceChildren(el('p', {}, `Aux manches ${AUG_ROUNDS.join(', ')}, chaque joueur choisit 1 optimisation parmi 3. Le palier est le même pour tous, et chaque proposition peut être changée une fois.`),
      ...Object.keys(TIERS).flatMap((t) => [el('h4', { style: `color:${TIERS[t].color}` }, TIERS[t].name), el('div.grid.auggrid', {}, Object.values(AUGMENTS).filter((a) => a.tier === t).map((a) => el('div.irow', {}, pic(augImg(a.id), 'augic'), el('p', {}, el('b', {}, a.name), ' ', a.txt))))]));
    else if (k === 'familles') body.replaceChildren(el('div.fams', {}, Object.keys(TRAITS).map((t) => el('div.fam', {}, pic(traitImg(t)), el('div', {}, familyTip(t, 0, null))))));
    else body.replaceChildren(...[1, 2, 3, 4, 5].flatMap((c) => [el('h4', {}, c === 5 ? 'Légendaires (5 pièces)' : `${c} pièce${c > 1 ? 's' : ''}`), el('div.cards', {}, Object.values(UNITS).filter((u) => u.cost === c).map((u) => unitCard(u.id)))]));
  };
  for (const [k, n] of [['familles', 'Familles'], ['unites', 'Unités'], ['objets', 'Objets'], ['optimisations', 'Optimisations']]) tabs.append(el('button', { 'data-k': k, onclick: () => { play('click'); show(k); } }, n));
  book = el('div#book', {}, el('div.hd', {}, el('h2', {}, 'Grimoire'), tabs, el('button.x', { onclick: closeBook, 'aria-label': 'Fermer' }, '×')), body);
  ui.append(book); show('familles');
}
