const API = 'https://discord.com/api/v10';

export default async function handler(req, res) {
  try {
    const guildId = req.query.guildId;

    if (!guildId) {
      return res.status(400).json({
        error: 'Missing guildId'
      });
    }

    const response = await fetch(
      `${API}/guilds/${guildId}?with_counts=true`,
      {
        headers: {
          Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`
        }
      }
    );

    if (!response.ok) {
      const text = await response.text();

      return res.status(response.status).json({
        error: text
      });
    }

    const guild = await response.json();

    return res.status(200).json({
      members: guild.approximate_member_count ?? 0,
      active: guild.approximate_presence_count ?? 0,
      messages: 0,
      uptime: null
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
