export default async function handler(req, res) {
  try {
  const code = req.body?.code;
export default async function handler(req, res) {
  try {
  const code = req.body?.code;

if (!code) {
  return res.status(400).json({
    error: 'Missing authorization code',
    body: req.body
  });
}

    if (!code) {
      return res.status(400).json({
        error: 'Missing authorization code',
      });
    }

    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.DISCORD_REDIRECT_URI,
    });

    const response = await fetch(
      'https://discord.com/api/oauth2/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Discord API Error',
        details: data.error_description || data.error,
      });
    }

    const userResponse = await fetch(
      'https://discord.com/api/oauth2/@me',
      {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      }
    );

    let userInfo = null;

    if (userResponse.ok) {
      userInfo = await userResponse.json();
    }

    return res.status(200).json({
      access_token: data.access_token,
      token_type: data.token_type,
      expires_in: data.expires_in,
      scope: data.scope,
      user: userInfo?.user,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message,
    });
  }
}
if (!code) {
  return res.status(400).json({
    error: 'Missing authorization code',
    body: req.body
  });
}

    if (!code) {
      return res.status(400).json({
        error: 'Missing authorization code',
      });
    }

    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.DISCORD_REDIRECT_URI,
    });

    const response = await fetch(
      'https://discord.com/api/oauth2/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Discord API Error',
        details: data.error_description || data.error,
      });
    }

    const userResponse = await fetch(
      'https://discord.com/api/oauth2/@me',
      {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      }
    );

    let userInfo = null;

    if (userResponse.ok) {
      userInfo = await userResponse.json();
    }

    return res.status(200).json({
      access_token: data.access_token,
      token_type: data.token_type,
      expires_in: data.expires_in,
      scope: data.scope,
      user: userInfo?.user,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message,
    });
  }
}
