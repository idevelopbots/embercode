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

  list.forEach(g => {
    const manage = canManage(g);
    const botInServer = g.bot_present === true; 
    const isActive = manage && botInServer; // Only active if you have perms AND bot is there
    
    const icon = guildIcon(g);
    const count = g.approximate_member_count;
    const members = count > 0 ? `${count.toLocaleString()} members` : '';

    // Create a button if active, otherwise a div (so it's not clickable)
    const card = document.createElement(isActive ? 'button' : 'div');
    
    // Use 'manageable' class for active, 'no-permission' for inactive (which greys it out via CSS)
    card.className = 'card ' + (isActive ? 'manageable' : 'no-permission');
    
    card.innerHTML = `
      <div class="card-header">
        <img src="${escapeHtml(icon)}" class="server-icon" alt="" loading="lazy">
        <div><div class="card-title">${escapeHtml(g.name)}</div><div class="card-members">${members}</div></div>
      </div>
      <div class="card-footer">
        ${isActive
          ? `<span class="badge badge-success"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>${g.owner ? 'Owner' : 'Can manage'}</span><span class="open-hint">Open</span>`
          : `<span class="badge badge-muted">${!manage ? 'No permission' : 'Cardinal isn't in this server'}</span>`}
      </div>`;

    // Only add the click listener if the server is active
    if (isActive) {
      card.addEventListener('click', () => openServerDashboard(g, icon));
    }
    
    grid.appendChild(card);
  });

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
