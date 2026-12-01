import { requirePlus } from './plus.js';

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
  try {
    const response = await fetch(
      `${API}/guilds/${guildId}?with_counts=true`,
      {
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const guild = await response.json();

    return {
      approximate_member_count:
        guild.approximate_member_count ?? null,
      approximate_presence_count:
        guild.approximate_presence_count ?? null,
    };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');

    const auth = await requirePlus(req, res);

    if (!auth) {
      return;
    }

    const response = await fetch(
      `${API}/users/@me/guilds`,
      {
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      return res.status(response.status).json({
        error: 'Failed to fetch guilds',
        details: errorText,
      });
    }

    const guilds = await response.json();

    if (!Array.isArray(guilds)) {
      return res.status(500).json({
        error: 'Discord did not return a guild array',
        response: guilds,
      });
    }

    const MANAGE = 0x20n;
    const ADMIN = 0x8n;

    const manageable = (guild) => {
      const perms = BigInt(guild.permissions || 0);

      return (
        guild.owner ||
        (perms & MANAGE) === MANAGE ||
        (perms & ADMIN) === ADMIN
      );
    };

    const enriched = await mapLimit(
      guilds,
      5,
      async (guild) => {
        // Check bot presence for ALL guilds so the frontend can grey them out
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
      stack: error.stack,
    });
  }
}
