// Vercel serverless function: /api/update-bot-profile
// Required env vars: BOT_TOKEN
// Optional env vars: SUPPORT_SERVER_ID, PLUS_ROLE_ID
const API = 'https://discord.com/api/v10';
const SUPPORT_SERVER_ID = process.env.SUPPORT_SERVER_ID || '1575568745471025392';
const PLUS_ROLE_ID = process.env.PLUS_ROLE_ID || '1575630956310695976';
const MANAGE_GUILD = 0x20n;
const ADMIN = 0x8n;

export const config = { api: { bodyParser: { sizeLimit: '4mb' } } };

async function discord(path, headers, options = {}) {
  const r = await fetch(API + path, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  let data = null;
  try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const botToken = process.env.BOT_TOKEN;
  if (!botToken) {
    console.error('[PROFILE] BOT_TOKEN env var is missing');
    return res.status(500).json({ error: 'Server configuration error: BOT_TOKEN is not set' });
  }

  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing access token' });

  const { guildId, nickname, avatar, status } = req.body || {};
  if (!/^\d{17,20}$/.test(guildId || '')) return res.status(400).json({ error: 'Invalid server ID' });
  if (nickname && nickname.length > 32) return res.status(400).json({ error: 'Nickname must be 32 characters or fewer' });
  if (avatar && !/^data:image\/(png|jpeg|gif);base64,/.test(avatar)) return res.status(400).json({ error: 'Avatar must be a PNG, JPG or GIF' });

  try {
    const userHeaders = { Authorization: auth };
    const botHeaders = { Authorization: `Bot ${botToken}` };

    // 1. Who is calling?
    const me = await discord('/users/@me', userHeaders);
    if (!me.ok) return res.status(401).json({ error: 'Your session expired. Log in again.' });

    // 2. Do they manage this server?
    const guilds = await discord('/users/@me/guilds', userHeaders);
    if (!guilds.ok) return res.status(guilds.status === 429 ? 429 : 401).json({ error: 'Could not verify your servers. Try again shortly.' });
    const guild = guilds.data.find(g => g.id === guildId);
    const perms = BigInt(guild?.permissions || 0);
    if (!guild || !(guild.owner || (perms & MANAGE_GUILD) === MANAGE_GUILD || (perms & ADMIN) === ADMIN)) {
      return res.status(403).json({ error: 'You need Manage Server permission in that server' });
    }

    // 3. Do they have the Plus role in the support server?
    const member = await discord(`/guilds/${SUPPORT_SERVER_ID}/members/${me.data.id}`, botHeaders);
    if (!member.ok || !member.data.roles?.includes(PLUS_ROLE_ID)) {
      return res.status(403).json({ error: 'You need the Plus role in the support server' });
    }

    // 4. Update the bot's own profile in that server
    const body = {};
    if (nickname !== undefined) body.nick = nickname || null;
    if (avatar) body.avatar = avatar;

    if (Object.keys(body).length) {
      const result = await discord(`/guilds/${guildId}/members/@me`, botHeaders, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!result.ok) {
        console.error('[PROFILE] Discord error', result.status, JSON.stringify(result.data));
        const msg = result.status === 403 ? 'The bot lacks permission (it needs Change Nickname in that server)'
          : result.status === 404 ? 'The bot is not in that server'
          : result.status === 429 ? 'Discord is rate limiting profile changes. Wait a minute and try again.'
          : (result.data?.message || 'Discord rejected the update');
        return res.status(result.status === 429 ? 429 : 400).json({ error: msg, details: result.data });
      }
    }

    // Status/presence is not available over REST: it is set by the bot's gateway connection.
    const warnings = status ? ['Status was not applied: it needs the bot process to set its presence.'] : [];
    return res.status(200).json({ success: true, warnings });
  } catch (error) {
    console.error('[PROFILE] Unhandled exception:', error);
    return res.status(500).json({ error: 'Internal server error', details: error.message });
  }
}
