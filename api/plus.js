// plus.js

const SUPPORT_SERVER_ID = '1575568745471025392';
const PLUS_ROLE_ID = '1575630956310695976';
const INVITE_URL = 'https://discord.gg/Ez2F9jaVTE';

const MANAGE_GUILD = 0x20n;
const ADMIN = 0x8n;

function getToken(req) {
  return (req.headers.authorization || '')
    .replace(/^Bearer\s+/i, '')
    .trim();
}

async function requirePlus(req, res) {
  const token = getToken(req);

  if (!token) {
    res.status(401).json({
      error: 'Not signed in',
      code: 'session_expired'
    });
    return null;
  }
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const auth = await requirePlus(req, res);
  if (!auth) return; // requirePlus already sent the 401/403
  return res.status(200).json({ ok: true, user: auth.user ?? null });
}
  const oauthResponse = await fetch(
    'https://discord.com/api/oauth2/@me',
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!oauthResponse.ok) {
    res.status(401).json({
      error: 'Invalid or expired token',
      code: 'session_expired'
    });
    return null;
  }

  const info = await oauthResponse.json();

  if (!info.user || info.application?.id !== process.env.CLIENT_ID) {
    res.status(401).json({
      error: 'Invalid token',
      code: 'session_expired'
    });
    return null;
  }

  const memberResponse = await fetch(
    `https://discord.com/api/guilds/${SUPPORT_SERVER_ID}/members/${info.user.id}`,
    {
      headers: {
        Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`
      }
    }
  );

  const member = memberResponse.ok
    ? await memberResponse.json()
    : null;

  if (
    !member ||
    !Array.isArray(member.roles) ||
    !member.roles.includes(PLUS_ROLE_ID)
  ) {
    res.status(403).json({
      error: `You need the Plus Role in our support server (${INVITE_URL}).`,
      code: 'plus_required'
    });
    return null;
  }

  return {
    user: info.user,
    token
  };
}

async function requireGuildManager(token, guildId, res) {
  const response = await fetch(
    'https://discord.com/api/users/@me/guilds',
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    res.status(401).json({
      error: 'Could not verify your servers',
      code: 'session_expired'
    });
    return false;
  }

  const guilds = await response.json();

  const guild = guilds.find(
    g => g.id === String(guildId)
  );

  const permissions = BigInt(guild?.permissions || 0);

  const hasPermission =
    !!guild &&
    (
      guild.owner ||
      (permissions & MANAGE_GUILD) === MANAGE_GUILD ||
      (permissions & ADMIN) === ADMIN
    );

  if (!hasPermission) {
    res.status(403).json({
      error: 'You do not have permission to manage that server.'
    });
    return false;
  }

  return true;
}

export {
  requirePlus,
  requireGuildManager,
  SUPPORT_SERVER_ID,
  PLUS_ROLE_ID,
  INVITE_URL
};
