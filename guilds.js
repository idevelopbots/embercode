const { requirePlus } = require('./plus.js'); // Fixed: was import from './_plus.js'
const API = 'https://discord.com/api';

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }));
  return out;
}

// Asks Discord for counts using the BOT token (works for servers the bot is in).
async function botCounts(guildId) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(`${API}/guilds/${guildId}?with_counts=true`, {
      headers: { Authorization: `Bot ${process.env.BOT_TOKEN}` }
    });
    if (r.status === 429) {
      const d = await r.json().catch(() => ({}));
      await new Promise(res => setTimeout(res, Math.min((d.retry_after || 1) * 1000, 3000)));
      continue;
    }
    if (!r.ok) return null;
    const g = await r.json();
    return {
      approximate_member_count: g.approximate_member_count ?? null,
      approximate_presence_count: g.approximate_presence_count ?? null
    };
  }
  return null;
}

// Fixed: was export default async function handler
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const auth = await requirePlus(req, res);
  if (!auth) return;

  // Fixed: removed ?with_counts=true (invalid for this endpoint)
  const r = await fetch(`${API}/users/@me/guilds`, {
    headers: { Authorization: `Bearer ${auth.token}` }
  });
  if (!r.ok) return res.status(r.status === 401 ? 401 : 502).json({
    error: 'Failed to fetch servers', code: r.status === 401 ? 'session_expired' : undefined
  });
  const guilds = await r.json();

  // Only look up counts for servers the user can manage (keeps requests low)
  const MANAGE = 0x20n, ADMIN = 0x8n;
  const manageable = g => g.owner || (BigInt(g.permissions || 0) & (MANAGE | ADMIN)) !== 0n;

  const enriched = await mapLimit(guilds, 5, async g => {
    if (!manageable(g)) return g;
    const counts = await botCounts(g.id);
    return counts ? { ...g, ...counts, bot_present: true } : { ...g, bot_present: false };
  });

  res.status(200).json(enriched);
};
