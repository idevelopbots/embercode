// Shared helpers
const SUPPORT_SERVER_ID = '1575568745471025392';
const PLUS_ROLE_ID = '1575630956310695976';
const INVITE_URL = 'https://discord.gg/Ez2F9jaVTE';
const MANAGE_GUILD = 0x20n;
const ADMIN = 0x8n;

function getToken(req) {
  return (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
}

/**
 * Verifies the Bearer token belongs to YOUR Discord app and that its user
 * currently holds the Plus role. Sends the error response itself and returns
 * null on failure, so callers just do: const user = await requirePlus(req, res); if (!user) return;
 * On success returns { user, token }.
 */
async function requirePlus(req, res) {
  const token = getToken(req);
  if (!token) {
    res.status(401).json({ error: 'Not signed in', code: 'session_expired' });
    return null;
  }

  const o = await fetch('https://discord.com/api/oauth2/@me', {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!o.ok) {
    res.status(401).json({ error: 'Invalid or expired token', code: 'session_expired' });
    return null;
  }

  const info = await o.json();
  if (!info.user || info.application?.id !== process.env.CLIENT_ID) {
    res.status(401).json({ error: 'Invalid token', code: 'session_expired' });
    return null;
  }

  const m = await fetch(
    `https://discord.com/api/guilds/${SUPPORT_SERVER_ID}/members/${info.user.id}`,
    { headers: { Authorization: `Bot ${process.env.BOT_TOKEN}` } }
  );
  const member = m.ok ? await m.json() : null;
  if (!member || !Array.isArray(member.roles) || !member.roles.includes(PLUS_ROLE_ID)) {
    res.status(403).json({
      error: `You need the Plus Role in our support server (${INVITE_URL}).`,
      code: 'plus_required'
    });
    return null;
  }

  return { user: info.user, token };
}

/**
 * Use in endpoints that act on a specific server (e.g. update-bot-profile).
 * Confirms the signed-in user is owner / Manage Server / Administrator in that guild.
 */
async function requireGuildManager(token, guildId, res) {
  const r = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!r.ok) {
    res.status(401).json({ error: 'Could not verify your servers', code: 'session_expired' });
    return false;
  }

  const guilds = await r.json();
  const g = guilds.find(x => x.id === String(guildId));
  const perms = BigInt(g?.permissions || 0);
  const ok = !!g && (g.owner || (perms & MANAGE_GUILD) === MANAGE_GUILD || (perms & ADMIN) === ADMIN);

  if (!ok) {
    res.status(403).json({ error: 'You do not have permission to manage that server.' });
    return false;
  }
  return true;
}

// Export as CommonJS
module.exports = { requirePlus, requireGuildManager, SUPPORT_SERVER_ID, PLUS_ROLE_ID, INVITE_URL };
