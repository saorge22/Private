// Connexion : dans Discord (Activité) on utilise le compte du joueur, sinon un simple pseudo.
const qs = new URLSearchParams(location.search);
export const inDiscord = qs.has('frame_id');
let prefix = '';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* stockage bloqué */ } },
};
export { store };

async function api(path, opt) {
  for (const pre of inDiscord ? ['', '/.proxy'] : ['']) {
    try {
      const r = await fetch(pre + path, opt);
      const j = await r.json();
      prefix = pre;
      if (!r.ok) throw Object.assign(new Error(j.error || 'Erreur ' + r.status), { final: true });
      return j;
    } catch (e) { if (e.final || pre || !inDiscord) throw e; }
  }
}

async function loginDiscord(status) {
  status('Connexion à Discord…');
  const { clientId } = await api('/api/config');
  if (!clientId) throw new Error('DISCORD_CLIENT_ID manque dans le fichier .env du serveur.');
  const { DiscordSDK } = await import('/vendor/discord-sdk.js');
  const sdk = new DiscordSDK(clientId);
  await sdk.ready();
  sdk.commands.setOrientationLockState?.({ lock_state: 3 }).catch(() => {}); // paysage sur mobile
  const { code } = await sdk.commands.authorize({ client_id: clientId, response_type: 'code', state: '', prompt: 'none', scope: ['identify'] });
  const { access_token, session } = await api('/api/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
  await sdk.commands.authenticate({ access_token });
  return { session, room: 'discord-' + sdk.instanceId };
}

/** askName : demande un pseudo hors Discord. onMsg reçoit chaque message du serveur. */
export async function connect({ askName, status, onMsg }) {
  let hello;
  if (inDiscord) hello = await loginDiscord(status);
  else {
    let guest = store.get('guest');
    if (!guest || qs.has('nouveau')) { guest = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36); if (!qs.has('nouveau')) store.set('guest', guest); }
    const name = qs.get('nom') || await askName(store.get('name') || '');
    if (!qs.has('nom')) store.set('name', name);
    hello = { guest, name, room: 'web-' + (qs.get('salon') || 'public') };
  }
  let ws, tries = 0, stop = false;
  const open = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${prefix}/ws`);
    let ok = false;
    ws.onopen = () => { ok = true; tries = 0; ws.send(JSON.stringify({ t: 'join', ...hello })); };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'auth') { stop = true; location.reload(); return; }
      onMsg(m);
    };
    ws.onclose = (e) => {
      if (stop) return;
      if (e.code === 4001) { onMsg({ t: 'closed', msg: 'Le jeu est ouvert dans une autre fenêtre.' }); return; }
      if (!ok && inDiscord) prefix = prefix ? '' : '/.proxy';
      onMsg({ t: 'offline' });
      setTimeout(open, Math.min(5000, 500 * 2 ** tries++));
    };
  };
  status('Entrée dans l’arène…');
  open();
  return (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
}
