// Images fabriquées à la volée : carrés provisoires des unités sans skin, et icônes de famille.
import { UNITS, TRAITS } from '../shared/data.js';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const num = (x, y, size, n) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="${size}" fill="#fff" stroke="#14181d" stroke-width="${size / 12}" paint-order="stroke">${n}</text>`;

/** '/img/gen/unit-phenix.svg' -> contenu SVG, ou null */
export function generated(path) {
  const m = /^\/img\/gen\/(unit|card|shop|trait)-([a-z]+)\.svg$/.exec(path);
  if (!m) return null;
  const [, kind, id] = m;
  if (kind === 'trait') { const t = Object.hasOwn(TRAITS, id) && TRAITS[id]; return t?.glyph ? svg(64, 64, t.glyph.replaceAll('"C"', `"${t.color}"`)) : null; }
  const u = Object.hasOwn(UNITS, id) && UNITS[id];
  if (!u?.color) return null;
  if (kind === 'card') return svg(293, 129, `<rect width="293" height="129" fill="${u.color}"/>${num(146, 92, 84, u.cost)}`);
  if (kind === 'shop') return svg(293, 129, `<rect width="293" height="129" fill="${u.color}"/><rect width="165" height="129" fill="#10151a" opacity=".55"/>${num(228, 98, 62, u.cost)}`); // chiffre à droite, les familles sont écrites à gauche
  return svg(420, 420, `<rect x="62" y="98" width="296" height="296" rx="22" fill="${u.color}" stroke="#14181d" stroke-width="14"/>${num(210, 322, 210, u.cost)}`);
}
