// Point d'entrée : état du jeu, messages du serveur, souris / doigt / clavier.
import { GAME_NAME, isComponent, combine } from '/shared/data.js';
import { W, H, SHOP, cellAt, benchAt } from './geo.js';
import { connect } from './net.js';
import { loadImages, resize, drawScene, hits, spots, Fight } from './render.js';
import { play } from './audio.js';
import * as UI from './ui.js';

document.title = GAME_NAME;
export const S = { phase: null, players: [], you: null, me: null, viewId: null, viewed: null, fight: null, fights: null, drag: null, selected: null, deadline: 0 };
let sendRaw = () => {};
export const send = (m) => sendRaw(m);

const stage = document.getElementById('stage'), cv = document.getElementById('cv');
let sc = 1;
function fit() {
  sc = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(${(innerWidth - W * sc) / 2}px, ${(innerHeight - H * sc) / 2}px) scale(${sc})`;
  document.body.classList.toggle('portrait', innerHeight > innerWidth * 1.15);
  resize(sc);
}
addEventListener('resize', fit); fit();

// ── Messages du serveur ──
function onMsg(m) {
  if (m.t === 'state') {
    const was = S.phase, wasRound = S.stage + '-' + S.round;
    Object.assign(S, m); S.off = false;
    S.deadline = performance.now() + m.left;
    S.draftNext = m.draft ? performance.now() + m.draft.next : 0;
    if (!S.players.some((p) => p.id === S.viewId)) S.viewId = S.you;
    S.viewed = S.players.find((p) => p.id === S.viewId) || S.players[0];
    if (!S.viewed?.alive && S.phase !== 'end' && S.viewId === S.you) S.viewed = S.players.find((p) => p.alive) || S.viewed;
    if (!['combat', 'result'].includes(S.phase)) { S.fight = null; S.fights = null; }
    else if (S.fights) pickFight();
    if (S.drag?.uid && !findMine(S.drag.uid)) S.drag = null;
    if (was !== S.phase || wasRound !== S.stage + '-' + S.round) UI.phaseChanged(was);
  } else if (m.t === 'fights') {
    S.fights = { ...m, at: performance.now() - m.elapsed };
    pickFight(); play('fight');
  } else if (m.t === 'err') { UI.toast(m.msg, 'bad'); play('error'); }
  else if (m.t === 'offline') { S.off = true; }
  else if (m.t === 'closed') { UI.fatal(m.msg); return; }
  UI.render();
}
function pickFight() {
  const id = S.viewed?.id, F = S.fights;
  const f = F?.fights.find((x) => x.a === id || (x.b === id && !x.ghost));
  if (!f) { S.fight = null; return; }
  if (S.fight?.f !== f || S.fight.viewer !== id) { S.fight = new Fight(f, performance.now() - F.at, id); S.fight.viewer = id; }
}
export function view(id) {
  S.viewId = id; S.viewed = S.players.find((p) => p.id === id); S.selected = null; S.info = null;
  if (S.fights) pickFight();
  UI.render();
}
export const self = () => S.players.find((p) => p.id === S.you);
function findMine(uid) { const p = self(); return p && (p.board.find((u) => u.uid === uid) || p.bench.find((u) => u?.uid === uid)); }

// ── Glisser-déposer ──
const pt = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }; };
const inside = (h, p) => Math.abs(p.x - h.x) <= h.w && Math.abs(p.y - h.y) <= h.h;
const hitAt = (p, f = () => true) => { for (let i = hits.length - 1; i >= 0; i--) if (f(hits[i]) && inside(hits[i], p)) return hits[i]; };
export const overShop = (p) => p.y >= SHOP.y - 4 && p.x >= SHOP.x && p.x <= SHOP.x + SHOP.w;

cv.addEventListener('pointerdown', (e) => {
  const p = pt(e), mine = S.viewed?.id === S.you, h = hitAt(p);
  S.info = null; S.selected = null;
  if (h && mine && self()?.alive) {
    S.drag = h.uid ? { uid: h.uid, unit: h.unit, ...p, sx: p.x, sy: p.y } : { item: h.item, id: h.id, ...p, sx: p.x, sy: p.y };
    cv.setPointerCapture(e.pointerId);
  } else if (h) { S.info = h.uid ? { unit: h.unit } : { item: h.id }; S.selected = h.uid; }
  else if (S.fight) { const k = S.fight.hits?.findLast((q) => inside(q, p)); if (k) S.info = { unit: k.u, live: k.u }; }
  UI.render();
});
cv.addEventListener('pointermove', (e) => {
  const d = S.drag; if (!d) return;
  Object.assign(d, pt(e));
  if (!d.active && Math.hypot(d.x - d.sx, d.y - d.sy) > 7) { d.active = true; UI.render(); }
  if (!d.active) return;
  if (d.uid) { d.bench = benchAt(d.x, d.y + 14); d.cell = d.bench < 0 && S.phase !== 'combat' ? cellAt(d.x, d.y + 14) : null; d.sell = overShop(d); UI.sellHover(d.sell); }
  else d.over = hitAt(d, (h) => h.uid)?.uid;
});
function drop() {
  const d = S.drag; S.drag = null;
  if (!d) return;
  if (!d.active) { S.info = d.uid ? { unit: d.unit } : { item: d.id }; S.selected = d.uid; play('click'); UI.render(); return; }
  if (d.item !== undefined) { if (d.over) { send({ t: 'equip', i: d.item, uid: d.over }); play('drop'); } }
  else if (d.sell) { send({ t: 'sell', uid: d.uid }); play('sell'); }
  else if (d.bench >= 0) moveUnit(d.uid, { bench: d.bench });
  else if (d.cell) moveUnit(d.uid, d.cell);
  UI.render();
}
cv.addEventListener('pointerup', drop);
cv.addEventListener('pointercancel', () => { S.drag = null; UI.render(); });
function moveUnit(uid, to) {
  send({ t: 'move', uid, ...to }); play('drop');
  // Déplacement affiché tout de suite ; le serveur confirme ensuite
  const p = self(), u = findMine(uid), onB = p.board.includes(u), o = to.bench !== undefined ? p.bench[to.bench] : p.board.find((x) => x.r === to.r && x.c === to.c);
  if (!u || u === o || (!onB && to.bench === undefined && !o && p.board.length >= p.cap) || (S.phase === 'combat' && (onB || to.bench === undefined))) return;
  const from = onB ? { r: u.r, c: u.c } : { bench: p.bench.indexOf(u) };
  for (const x of [u, o]) if (x) { const i = p.bench.indexOf(x); if (i >= 0) p.bench[i] = null; else p.board = p.board.filter((y) => y !== x); }
  const put = (x, w) => { if (w.bench !== undefined) p.bench[w.bench] = x; else { x.r = w.r; x.c = w.c; p.board.push(x); } };
  put(u, to); if (o) put(o, from);
}

let mouse = { x: 0, y: 0 }, over = null; // over : position à l'écran, seulement pour une vraie souris
addEventListener('pointermove', (e) => { mouse = pt(e); over = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
document.documentElement.addEventListener('pointerleave', () => { over = null; });

/** Ce qui se trouve sous la souris, pour la description au survol */
function hovered() {
  if (!over) return null;
  const box = (h) => ({ l: h.x - h.w, r: h.x + h.w, t: h.y - h.h, b: h.y + h.h }), d = S.drag;
  if (d?.active) { // un composant tenu au-dessus d'une unité : montre l'objet obtenu
    const h = d.item !== undefined && d.over && hits.find((q) => q.uid === d.over), c = h && isComponent(d.id) && h.unit.items.find(isComponent);
    return c ? { key: 'mix' + d.over, item: combine(c, d.id), box: box(h) } : null;
  }
  const e = document.elementFromPoint(over.x, over.y);
  if (e && e !== cv) {
    const q = e.closest('[data-item],[data-unit],[data-aug]');
    if (!q) return null;
    const a = pt({ clientX: q.getBoundingClientRect().left, clientY: q.getBoundingClientRect().top }), b = pt({ clientX: q.getBoundingClientRect().right, clientY: q.getBoundingClientRect().bottom });
    return { key: 'el' + (q.dataset.item || q.dataset.unit || q.dataset.aug) + Math.round(a.x) + ',' + Math.round(a.y), item: q.dataset.item, unit: q.dataset.unit, aug: q.dataset.aug, star: +q.dataset.star || 0, box: { l: a.x, t: a.y, r: b.x, b: b.y } };
  }
  if (!e || !S.phase || ['lobby', 'end'].includes(S.phase)) return null;
  const h = hitAt(mouse);
  if (h) return h.uid ? { key: 'u' + h.uid, mine: h.unit, box: box(h) } : { key: 'i' + h.item + h.id, item: h.id, stock: true, box: box(h) };
  const k = S.fight?.hits?.findLast((q) => inside(q, mouse));
  if (k) return { key: 'f' + k.u.key, live: k.u, box: box(k) };
  const s = spots.findLast((q) => inside(q, mouse));
  return s ? { key: 's' + (s.chest || s.mob.id) + s.x, chest: s.chest, has: s.has, mob: s.mob, box: box(s) } : null;
}
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.repeat || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { S.info = null; S.selected = null; UI.closeBook(); UI.render(); }
  if (!self()?.alive) return;
  if (k === 'd') UI.act.reroll(); else if (k === 'f') UI.act.xp();
  else if (k === 'e' && S.viewed?.id === S.you) { const h = hitAt(mouse, (q) => q.uid); if (h) { send({ t: 'sell', uid: h.uid }); play('sell'); } }
});
addEventListener('contextmenu', (e) => e.preventDefault());

// ── Boucle d'affichage ──
let last = performance.now(), lastTick = 0;
function frame(now) {
  requestAnimationFrame(frame); // demandé d'abord : une erreur d'affichage ne fige pas le jeu
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.phase && !['lobby'].includes(S.phase)) drawScene(S, dt);
  if (now - lastTick > 100) { lastTick = now; UI.tick(); UI.tip(hovered()); }
}

(async () => {
  try {
    UI.loading('Chargement…', 0);
    await Promise.all([loadImages((k) => UI.loading('Chargement…', k)), document.fonts.load('800 20px "Alegreya Sans SC"'), document.fonts.load('700 16px "Alegreya Sans"')]);
    sendRaw = await connect({ askName: UI.askName, status: (s) => UI.loading(s, 1), onMsg });
    requestAnimationFrame(frame);
  } catch (e) { console.error(e); UI.fatal(e?.message || 'Impossible de se connecter.'); }
})();
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__S = S; // pour le débogage
