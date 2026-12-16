// Position des cases, mesurée sur la map (image 1344 x 756). Le plateau est en perspective.
export const W = 1344, H = 816;
export const ROWG = [
  { x: 411.6, dx: 74.7, y: 227, ry: 28 }, { x: 440.8, dx: 77.4, y: 275.6, ry: 30 }, { x: 390.6, dx: 80.4, y: 327, ry: 31.6 },
  { x: 420.8, dx: 83.6, y: 383, ry: 34.6 }, { x: 367.4, dx: 87, y: 444, ry: 37.2 }, { x: 402.8, dx: 90.3, y: 509, ry: 40.4 },
];
export const cell = (r, c) => { const g = ROWG[r]; return { x: g.x + g.dx * c, y: g.y, s: g.dx / 90.3 }; };
export const BENCH = Array.from({ length: 9 }, (_, i) => ({ x: 302 + i * 82.6, y: 625, s: 0.82 }));
export const BENCH_TOP = Array.from({ length: 9 }, (_, i) => ({ x: 911 - i * 59.2, y: 148, s: 0.56 }));
// Coffres d'intérêts sur les socles de pierre : les miens à gauche (le premier en bas), ceux de l'adversaire à droite
export const CHESTS = [[286, 448], [298, 401], [308, 357], [319, 313], [330, 272]].map(([x, y]) => ({ x, y }));
export const CHESTS_TOP = [[974, 230], [985, 269], [994, 308], [1004, 352], [1015, 393]].map(([x, y]) => ({ x, y }));
// Réserve d'objets : 2 colonnes de 5, puis la dalle de pierre s'il y en a plus de 10
export const ITEMS = [...Array.from({ length: 10 }, (_, i) => ({ x: 218 + (i % 2) * 37, y: 236 + (i >> 1) * 38 })),
  ...Array.from({ length: 8 }, (_, i) => ({ x: 232 + (i % 4) * 34, y: 506 + (i >> 2) * 34 }))];
export const SHOP = { x: 170, y: 664, w: 1004, h: 152 };

export function hexPath(ctx, r, c, k = 1) {
  const g = ROWG[r], p = cell(r, c), rx = g.dx * 0.465 * k, ry = g.ry * k;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - ry); ctx.lineTo(p.x + rx, p.y - ry / 2); ctx.lineTo(p.x + rx, p.y + ry / 2);
  ctx.lineTo(p.x, p.y + ry); ctx.lineTo(p.x - rx, p.y + ry / 2); ctx.lineTo(p.x - rx, p.y - ry / 2); ctx.closePath();
}
export function cellAt(x, y, minRow = 3) {
  let best = null, bd = 1;
  for (let r = minRow; r < 6; r++) for (let c = 0; c < 7; c++) {
    const p = cell(r, c), dx = (x - p.x) / (ROWG[r].dx * 0.56), dy = (y - p.y) / (ROWG[r].ry * 1.05), d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = { r, c }; }
  }
  return best;
}
export function benchAt(x, y) {
  if (y < 575 || y > 662) return -1;
  const i = Math.round((x - BENCH[0].x) / 82.6);
  return i >= 0 && i < 9 ? i : -1;
}
