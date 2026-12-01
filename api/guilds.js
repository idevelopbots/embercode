module.exports = async function handler(req, res) {
  try {
    throw new Error('TEST ERROR');
  } catch (error) {
    return res.status(500).json({
      error: error.message,
      stack: error.stack
    });
  }
};
const { requirePlus } = require('./plus.js');

const API = 'https://discord.com/api';

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    })
  );

  return out;
}

async function botCounts(guildId) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(
      `${API}/guilds/${guildId}?with_counts=true`,
      {
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
        },
      }
    );

    if (r.status === 429) {
      const d = await r.json().catch(() => ({}));

      await new Promise((resolve) =>
        setTimeout(
          resolve,
          Math.min((d.retry_after || 1) * 1000, 3000)
        )
      );

      continue;
    }

    if (!r.ok) {
      return null;
    }

    const guild = await r.json();

    return {
      approximate_member_count:
        guild.approximate_member_count ?? null,
      approximate_presence_count:
        guild.approximate_presence_count ?? null,
    };
  }

  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  try {
    console.log('guilds.js loaded');
    const auth = await requirePlus(req, res);

    if (!auth) return;

    console.log({
      hasUserToken: !!auth.token,
      hasBotToken: !!process.env.DISCORD_BOT_TOKEN,
    });

    const response = await fetch(
      `${API}/users/@me/guilds`,
      {
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();

      console.error(
        'Discord guilds error:',
        response.status,
        error
      );

      return res
        .status(response.status === 401 ? 401 : 502)
        .json({
          error: 'Failed to fetch servers',
          discordStatus: response.status,
          discordResponse: error,
          code:
            response.status === 401
              ? 'session_expired'
              : undefined,
        });
    }

    const guilds = await response.json();

    const MANAGE = 0x20n;
    const ADMIN = 0x8n;

    const manageable = (guild) =>
      guild.owner ||
      (BigInt(guild.permissions || 0) &
        (MANAGE | ADMIN)) !==
        0n;

    const enriched = await mapLimit(
      guilds,
      5,
      async (guild) => {
        if (!manageable(guild)) {
          return guild;
        }

        const counts = await botCounts(guild.id);

        return counts
          ? {
              ...guild,
              ...counts,
              bot_present: true,
            }
          : {
              ...guild,
              bot_present: false,
            };
      }
    );

    return res.status(200).json(enriched);
  } catch (error) {
    console.error('GUILDS ERROR:', error);

    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message,
    });
  }
};
