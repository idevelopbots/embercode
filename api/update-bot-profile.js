// api/update-bot-profile.js  (Vercel serverless function)
// GET  /api/update-bot-profile?guildId=...   -> current bot profile in that server
// POST /api/update-bot-profile               -> update nickname / bio / avatar / banner
// DELETE /api/update-bot-profile?guildId=... -> reset profile to defaults
//
// Required env var:  DISCORD_BOT_TOKEN
// Optional env var:  SUPPORT_SERVER_ID (defaults to the ID used by the dashboard)

const API = 'https://discord.com/api/v10';
const SUPPORT_SERVER_ID = process.env.SUPPORT_SERVER_ID || '1575568745471025392';
const MANAGE_GUILD = 0x20n;
const ADMIN = 0x8n;
const IMAGE_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

const send = (res, status, body) => res.status(status).json(body);

async function discord(path, init = {}) {
  const r = await fetch(API + path, init);
  let data = null;
  try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}

async function authorize(req, guildId) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return { error: [401, { error: 'Missing token', code: 'session_expired' }] };

  const g = await discord('/users/@me/guilds', { headers: { Authorization: auth } });
  if (g.status === 401) return { error: [401, { error: 'Your session expired. Please log in again.', code: 'session_expired' }] };
  if (!g.ok) return { error: [502, { error: 'Could not verify your servers with Discord.' }] };

  if (!g.data.some(x => x.id === SUPPORT_SERVER_ID)) {
    return { error: [403, { error: 'You must be in the support server to use Plus.' }] };
  }
  const guild = g.data.find(x => x.id === guildId);
  if (!guild) return { error: [403, { error: 'You are not in that server.' }] };

  const perms = BigInt(guild.permissions || 0);
  const allowed = guild.owner || (perms & MANAGE_GUILD) === MANAGE_GUILD || (perms & ADMIN) === ADMIN;
  if (!allowed) return { error: [403, { error: 'You need the Manage Server permission.' }] };
  return { ok: true };
}

let cachedBotId = null;
async function getBotId() {
  if (cachedBotId) return cachedBotId;
  const r = await discord('/users/@me', { headers: botHeaders() });
  if (!r.ok) return null;
  cachedBotId = r.data.id;
  return cachedBotId;
}

function botHeaders() {
  return { Authorization: 'Bot ' + process.env.DISCORD_BOT_TOKEN, 'Content-Type': 'application/json' };
}

function shapeProfile(guildId, member) {
  const uid = member.user.id;
  const ext = function(h) { return h.startsWith('a_') ? 'gif' : 'png'; };
  const cdn = 'https://cdn.discordapp.com';
  return {
    nickname: member.nick || '',
    avatar: member.avatar ? cdn + '/guilds/' + guildId + '/users/' + uid + '/avatars/' + member.avatar + '.' + ext(member.avatar) + '?size=256' : null,
    banner: member.banner ? cdn + '/guilds/' + guildId + '/users/' + uid + '/banners/' + member.banner + '.' + ext(member.banner) + '?size=600' : null,
    globalAvatar: member.user.avatar
      ? cdn + '/avatars/' + uid + '/' + member.user.avatar + '.png?size=256'
      : cdn + '/embed/avatars/' + Number((BigInt(uid) >> 22n) % 6n) + '.png',
    botName: member.user.global_name || member.user.username,
  };
}

function discordError(res, r) {
  if (r.status === 404 || r.data?.code === 10007 || r.data?.code === 10004) {
    return send(res, 404, { error: 'Plus bot is not in this server. Invite it first, then try again.' });
  }
  const detail =
    r.data?.errors ? JSON.stringify(r.data.errors) :
    r.data?.message || 'Discord returned ' + r.status;
  const status = r.status === 429 ? 429 : r.status >= 500 ? 502 : r.status === 400 ? 400 : 502;
  return send(res, status, { error: r.status === 403 ? 'The bot is missing permissions in this server (' + detail + ').' : detail });
}

export default async function handler(req, res) {
  if (!process.env.DISCORD_BOT_TOKEN) {
    return send(res, 500, { error: 'Server is missing DISCORD_BOT_TOKEN.' });
  }

  try {
    // ---------- READ ----------
    if (req.method === 'GET') {
      const guildId = String(req.query.guildId || '');
      if (!/^\d{5,25}$/.test(guildId)) return send(res, 400, { error: 'Invalid guildId' });
      const a = await authorize(req, guildId);
      if (a.error) return send(res, ...a.error);

      const botId = await getBotId();
      if (!botId) return send(res, 502, { error: 'Could not identify the bot. Check DISCORD_BOT_TOKEN.' });
      const m = await discord('/guilds/' + guildId + '/members/' + botId, { headers: botHeaders() });
      if (!m.ok) return discordError(res, m);
      return send(res, 200, { profile: shapeProfile(guildId, m.data) });
    }

    // ---------- WRITE ----------
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const guildId = String(body.guildId || '');
      if (!/^\d{5,25}$/.test(guildId)) return send(res, 400, { error: 'Invalid guildId' });
      const a = await authorize(req, guildId);
      if (a.error) return send(res, ...a.error);

      const patch = {};

      if ('nickname' in body) {
        if (body.nickname !== null && (typeof body.nickname !== 'string' || body.nickname.length > 32)) {
          return send(res, 400, { error: 'Nickname must be 32 characters or fewer.' });
        }
        patch.nick = body.nickname || null;
      }
      if ('bio' in body) {
        if (body.bio !== null && (typeof body.bio !== 'string' || body.bio.length > 190)) {
          return send(res, 400, { error: 'Bio must be 190 characters or fewer.' });
        }
        patch.bio = body.bio || null;
      }
      for (const key of ['avatar', 'banner']) {
        if (!(key in body)) continue;
        if (body[key] !== null && !IMAGE_RE.test(String(body[key]))) {
          return send(res, 400, { error: 'Invalid ' + key + ' image.' });
        }
        patch[key] = body[key];
      }

      if (!Object.keys(patch).length) return send(res, 400, { error: 'Nothing to update.' });

      const r = await discord('/guilds/' + guildId + '/members/@me', {
        method: 'PATCH',
        headers: botHeaders(),
        body: JSON.stringify(patch),
      });
      if (!r.ok) return discordError(res, r);

      return send(res, 200, { ok: true, updated: Object.keys(patch), profile: shapeProfile(guildId, r.data) });
    }

    // ---------- RESET PROFILE ----------
    if (req.method === 'DELETE') {
      const guildId = String(req.query.guildId || '');
      if (!/^\d{5,25}$/.test(guildId)) return send(res, 400, { error: 'Invalid guildId' });
      const a = await authorize(req, guildId);
      if (a.error) return send(res, ...a.error);

      const botId = await getBotId();
      if (!botId) return send(res, 502, { error: 'Could not identify the bot. Check DISCORD_BOT_TOKEN.' });

      const patch = {
        nick: null,
        avatar: null,
        banner: null,
      };

      const r = await discord('/guilds/' + guildId + '/members/@me', {
        method: 'PATCH',
        headers: botHeaders(),
        body: JSON.stringify(patch),
      });
      if (!r.ok) return discordError(res, r);

      return send(res, 200, { ok: true, reset: true, profile: shapeProfile(guildId, r.data) });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    console.error('update-bot-profile failed:', e);
    return send(res, 500, { error: 'Unexpected server error. Check the function logs.' });
  }
}
