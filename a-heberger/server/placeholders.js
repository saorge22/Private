// Images fournies par le serveur : icônes de famille et d'optimisation (dessinées ici),
// et les unités dessinées par tools/make_skins.mjs (rangées dans server/skins.json).
import { readFileSync } from 'node:fs';
import { TRAITS } from '../shared/data.js';
import { AUGMENTS } from '../shared/augments.js';

const SKINS = JSON.parse(readFileSync(new URL('./skins.json', import.meta.url), 'utf8')); // { 'unit-phenix': webp en base64, … }
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 64 64">${body}</svg>`;

// Dessins des optimisations (64 x 64), en blanc sur la médaille
const G = {
  gold: '<circle cx="26" cy="38" r="11"/><circle cx="39" cy="28" r="11" stroke="K" stroke-width="3"/><path d="M39 22v12M35.500 25h5.500M35.500 31h5.500" stroke="K" stroke-width="2.500" fill="none"/>',
  book: '<path d="M32 22C27 18 20 17 14 18V44C20 43 27 44 32 48C37 44 44 43 50 44V18C44 17 37 18 32 22Z"/><path d="M32 22V48M19 25q5 0 8 2M19 31q5 0 8 2M45 25q-5 0-8 2M45 31q-5 0-8 2" stroke="K" stroke-width="2.500" fill="none"/>',
  dice: '<rect x="17" y="17" width="30" height="30" rx="7" transform="rotate(-10 32 32)"/><g fill="K"><circle cx="25" cy="26" r="3"/><circle cx="39" cy="24" r="3"/><circle cx="32" cy="32" r="3"/><circle cx="25.500" cy="40" r="3"/><circle cx="39.500" cy="38" r="3"/></g>',
  anvil: '<path d="M13 24H50C50 31 44 33 39 34V39L46 46H20L27 39V34C20 34 14 31 13 24Z"/><path d="M32 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff3c4"/>',
  bag: '<path d="M25 18L21 12H43L39 18C49 25 53 34 49 43Q46 50 32 50T15 43C11 34 15 25 25 18Z"/><path d="M24 20H40" stroke="K" stroke-width="3"/><path d="M32 27l2.500 5.500 6 .6-4.500 4 1.400 6L32 40l-5.400 3.100 1.400-6-4.500-4 6-.6Z" fill="K"/>',
  units: '<circle cx="23" cy="24" r="7"/><path d="M10 46C10 36 16 33 23 33S36 36 36 46Z"/><circle cx="41" cy="22" r="8" stroke="K" stroke-width="2.500"/><path d="M27 48C27 37 33 33 41 33S55 37 55 48Z" stroke="K" stroke-width="2.500"/>',
  heart: '<path d="M32 50C10 36 12 17 23 16C28 16 31 19 32 23C33 19 36 16 41 16C52 17 54 36 32 50Z"/><path d="M32 26V40M25 33H39" stroke="K" stroke-width="4"/>',
  skull: '<path d="M32 13C18 13 13 23 15 33C16 38 20 40 22 41V49H42V41C44 40 48 38 49 33C51 23 46 13 32 13Z"/><g fill="K"><circle cx="25" cy="31" r="5"/><circle cx="39" cy="31" r="5"/><path d="M32 35l-3 5h6Z"/></g><path d="M28 49V44M32 49V44M36 49V44" stroke="K" stroke-width="2.500"/>',
  speed: '<path d="M16 46L30 32 16 18H27L41 32 27 46ZM32 46L46 32 32 18H41L55 32 41 46Z"/>',
  sword: '<path d="M48 13L46 24 29 41 23 35 40 18Z"/><path d="M18 34L30 46M22 42L14 50" stroke="W" stroke-width="5" stroke-linecap="round"/>',
  shield: '<path d="M32 12L50 18V31C50 42 42 49 32 53C22 49 14 42 14 31V18Z"/><path d="M32 18V47C25 43 20 38 20 31V22Z" fill="K" opacity=".35"/>',
  target: '<circle cx="32" cy="32" r="16" fill="none" stroke="W" stroke-width="5"/><circle cx="32" cy="32" r="5"/><path d="M32 10V22M32 42V54M10 32H22M42 32H54" stroke="W" stroke-width="4"/>',
  fang: '<path d="M14 18Q32 27 50 18L48 25Q45 27 43 27L39 46 33 29H31L25 46 21 27Q19 27 16 25Z"/><path d="M39 47q-3 5 0 7q3-2 0-7Z" fill="#ff5a6e"/>',
  mana: '<path d="M32 11C40 24 46 29 46 38A14 14 0 0 1 18 38C18 29 24 24 32 11Z"/><path d="M25 38A7 7 0 0 0 31 45" stroke="K" stroke-width="3" fill="none" stroke-linecap="round"/>',
  star: '<path d="M32 11L38 25 53 26 42 36 45 51 32 43 19 51 22 36 11 26 26 25Z"/>',
  fist: '<path d="M18 28Q18 18 27 18H41Q49 18 49 27V35Q49 43 42 45V51H25V44Q18 41 18 33Z"/><path d="M26 19V29M33 18V29M40 19V29M18 32H34Q37 37 33 39" stroke="K" stroke-width="2.500" fill="none"/>',
  leaf: '<path d="M50 14C24 12 12 26 18 45C38 50 52 38 50 14Z"/><path d="M14 52L38 26M26 39V30M31 34H40" stroke="K" stroke-width="3" fill="none"/>',
  boom: '<path d="M32 9L37 22 49 15 44 28 57 32 44 37 49 50 37 43 32 56 27 43 15 50 20 37 7 32 20 28 15 15 27 22Z"/><circle cx="32" cy="32" r="7" fill="K"/>',
  axe: '<path d="M40 14L18 50" stroke="W" stroke-width="5" stroke-linecap="round"/><path d="M34 17C40 8 52 12 54 25C47 23 42 26 40 32L29 25Z"/>',
  mirror: '<ellipse cx="32" cy="27" rx="14" ry="16"/><ellipse cx="32" cy="27" rx="9.500" ry="11.500" fill="K"/><path d="M28 20L25 30M34 19L29 34" stroke="W" stroke-width="2.500"/><path d="M32 43V54M25 54H39" stroke="W" stroke-width="5" stroke-linecap="round"/>',
  phoenix: '<path d="M32 54C26 47 27 42 29 38C20 41 11 34 10 20C17 27 23 27 28 26C26 21 28 14 34 11C33 15 36 16 39 18L35 21Q36 24 36 26C41 27 47 27 54 20C53 34 44 41 35 38C37 42 38 47 32 54Z"/>',
  bolt: '<path d="M36 9L16 36H29L25 55 48 27H34Z"/>',
  gem: '<path d="M20 16H44L54 28 32 53 10 28Z"/><path d="M10 28H54M20 16L26 28 32 53 38 28 44 16M32 16L26 28M32 16L38 28" stroke="K" stroke-width="2.200" fill="none"/>',
};
const MEDAL = {
  argent: ['#eff5fa', '#7d90a2', '#3c4956', '#232c35'], or: ['#fff0b0', '#c08420', '#6e4510', '#3d2606'], prismatique: ['#9df5ff', '#ff9be4', '#5d35a0', '#2c1858'],
};
function medal(a) {
  const [c1, c2, c3, k] = MEDAL[a.tier], d = 'M32 2L58 17V47L32 62 6 47V17Z';
  return svg(128, 128, `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient><radialGradient id="b" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="${c3}"/><stop offset="1" stop-color="${k}"/></radialGradient></defs>
    <path d="${d}" fill="url(#a)" stroke="${k}" stroke-width="1.500"/><path d="M32 7L53.500 19.500V44.500L32 57 10.500 44.500V19.500Z" fill="url(#b)"/><g fill="#fff" transform="translate(4.500 4.500) scale(.86)">${G[a.icon].replaceAll('"K"', `"${k}"`).replaceAll('"W"', '"#fff"')}</g>`);
}

/** '/img/gen/unit-phenix.webp' -> { type, data }, ou null */
export function generated(path) {
  const m = /^\/img\/gen\/(unit|card|trait|aug)-([a-z0-9]+)\.(svg|webp)$/.exec(path);
  if (!m) return null;
  const [, kind, id] = m, S = (data) => data && { type: 'image/svg+xml', data };
  if (kind === 'trait') { const t = Object.hasOwn(TRAITS, id) && TRAITS[id]; return S(t?.glyph && svg(64, 64, t.glyph.replaceAll('"C"', `"${t.color}"`))) || null; }
  if (kind === 'aug') return Object.hasOwn(AUGMENTS, id) ? S(medal(AUGMENTS[id])) : null;
  const k = kind + '-' + id;
  return Object.hasOwn(SKINS, k) ? { type: 'image/webp', data: (SKINS[k] = typeof SKINS[k] === 'string' ? Buffer.from(SKINS[k], 'base64') : SKINS[k]) } : null;
}
