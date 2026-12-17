// Serveur : fichiers du jeu, connexion Discord, WebSocket et salons.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Game } from './game.js';
import { generated } from './placeholders.js';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
try { process.loadEnvFile(join(ROOT, '.env')); } catch { /* pas de .env : mode navigateur seulement */ }
const env = process.env;
const PORT = Number(env.PORT) || 3010;
const CLIENT_ID = (env.DISCORD_CLIENT_ID || '').trim();
const CLIENT_SECRET = (env.DISCORD_CLIENT_SECRET || '').trim();
const GUESTS = env.ALLOW_GUESTS !== '0';
const SPEED = Number(env.GAME_SPEED) || 1; // >1 : minuteurs accélérés, pour les tests
const SECRET = randomBytes(32);

// ── Sessions signées : le pseudo et l'identifiant viennent de Discord, pas du navigateur ──
const sign = (s) => createHmac('sha256', SECRET).update(s).digest('base64url');
const makeSession = (user) => { const b = Buffer.from(JSON.stringify(user)).toString('base64url'); return b + '.' + sign(b); };
function readSession(tok) {
  if (typeof tok !== 'string') return null;
  const [b, s] = tok.split('.');
  if (!b || !s) return null;
  const x = Buffer.from(s), y = Buffer.from(sign(b));
  if (x.length !== y.length || !timingSafeEqual(x, y)) return null;
  return JSON.parse(Buffer.from(b, 'base64url').toString());
}
const cleanName = (n) => String(n || '').replace(/[\p{C}]/gu, '').trim().slice(0, 20) || 'Joueur';

async function discordLogin(code) {
  const r = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, grant_type: 'authorization_code', code }),
  });
  if (!r.ok) throw new Error('échange du code refusé par Discord (' + r.status + ') : vérifie DISCORD_CLIENT_SECRET');
  const { access_token } = await r.json();
  const me = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: 'Bearer ' + access_token } });
  if (!me.ok) throw new Error('profil Discord illisible (' + me.status + ')');
  const u = await me.json();
  return { access_token, session: makeSession({ id: 'd' + u.id, name: cleanName(u.global_name || u.username),
    avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : null }) };
}

// ── HTTP ──
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  const json = (code, o) => { res.writeHead(code, { 'Content-Type': MIME['.js'].replace('text/javascript', 'application/json'), 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/\.proxy(?=\/)/, '');
    if (path === '/api/config') return json(200, { clientId: CLIENT_ID, guests: GUESTS });
    if (path === '/api/token' && req.method === 'POST') {
      let body = '';
      for await (const c of req) { body += c; if (body.length > 4000) return json(413, { error: 'trop long' }); }
      try { return json(200, await discordLogin(String(JSON.parse(body).code))); } catch (e) { console.error('Connexion Discord :', e.message); return json(401, { error: 'Connexion Discord refusée' }); }
    }
    const gen = generated(path);
    if (gen) { res.writeHead(200, { 'Content-Type': gen.type, 'Cache-Control': 'public, max-age=3600' }); return res.end(gen.data); }
    if (path === '/') path = '/index.html';
    const shared = path.startsWith('/shared/'), base = join(ROOT, shared ? 'shared' : 'public');
    const file = normalize(join(base, shared ? path.slice(7) : path));
    if (!file.startsWith(base + sep) || !MIME[extname(file)]) return json(404, { error: 'introuvable' });
    const data = await readFile(file);
    const asset = /\.(webp|jpg|svg|woff2)$/.test(file) || path.startsWith('/vendor/');
    res.writeHead(200, { 'Content-Type': MIME[extname(file)], 'Cache-Control': asset ? 'public, max-age=86400' : 'no-cache' });
    res.end(data);
  } catch { json(404, { error: 'introuvable' }); }
});

// ── Salons ── (une partie par lancement de l'Activité ; les joueurs d'un même salon jouent ensemble)
const rooms = new Map();
function getRoom(id) {
  let r = rooms.get(id);
  if (r) return r;
  r = { id, clients: new Set(), emptySince: 0, dirty: false };
  const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  r.game = new Game(id, {
    speed: SPEED, onChange: () => { r.dirty = true; },
    onFights: () => { const m = r.game.fightsView(); r.clients.forEach((ws) => send(ws, m)); },
  });
  r.send = send;
  r.timer = setInterval(() => {
    try { r.game.tick(); } catch (e) { console.error('Erreur dans le salon', id, e); }
    if (r.dirty) { r.dirty = false; r.clients.forEach((ws) => send(ws, r.game.view(ws.user.id))); }
    if (r.clients.size) r.emptySince = 0;
    else if (!r.emptySince) r.emptySince = Date.now();
    else if (Date.now() - r.emptySince > 3 * 60e3) { clearInterval(r.timer); rooms.delete(id); }
  }, 50);
  rooms.set(id, r);
  return r;
}

const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', (ws) => {
  let room = null, budget = 40;
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  const refill = setInterval(() => { budget = 40; }, 1000);
  ws.on('error', () => {});
  ws.on('message', (raw) => {
    if (--budget < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !room) {
      let user = readSession(m.session);
      if (!user && GUESTS && typeof m.guest === 'string' && m.guest.length >= 8)
        user = { id: 'g' + createHash('sha256').update(m.guest).digest('hex').slice(0, 16), name: cleanName(m.name), avatar: null };
      if (!user) { ws.send(JSON.stringify({ t: 'auth', msg: 'Reconnexion nécessaire' })); return; }
      if (rooms.size >= 500) return ws.close();
      ws.user = user;
      room = getRoom(String(m.room || 'salon').slice(0, 80));
      for (const o of room.clients) if (o.user.id === user.id) { o.replaced = true; o.close(4001); room.clients.delete(o); }
      room.clients.add(ws);
      room.game.join(user);
      if (room.game.phase === 'combat') room.send(ws, room.game.fightsView());
      room.dirty = true;
    } else if (room) {
      const err = room.game.act(ws.user.id, m);
      if (err) room.send(ws, { t: 'err', msg: err });
    }
  });
  ws.on('close', () => {
    clearInterval(refill);
    if (!room || ws.replaced) return;
    room.clients.delete(ws);
    room.game.leave(ws.user.id);
  });
});
setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 25000);

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Le port ${PORT} est déjà utilisé : le jeu tourne peut-être déjà. Sinon, change PORT dans .env.` : e);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log(`\n  Jeu prêt  →  http://localhost:${PORT}`);
  console.log(CLIENT_ID && CLIENT_SECRET ? '  Discord   →  configuré\n' : '  Discord   →  pas encore configuré (voir README.md)\n');
});
