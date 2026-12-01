export default async function handler(req, res) {
  try {
    const code = req.body?.code;

    if (!code) {
      return res.status(400).json({
        error: 'Missing authorization code',
      });
    }

    // Debug logs (remove later if you want)
    console.log({
      CLIENT_ID: process.env.CLIENT_ID,
      REDIRECT_URI: process.env.REDIRECT_URI,
      HAS_SECRET: !!process.env.CLIENT_SECRET,
    });

    const params = new URLSearchParams({
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.REDIRECT_URI,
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

    console.log('Discord token response:', data);

    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Discord API Error',
        discordResponse: data,
        status: response.status,
      });
    }

    const userResponse = await fetch(
      'https://discord.com/api/users/@me',
      {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      }
    );

    let user = null;

    if (userResponse.ok) {
      user = await userResponse.json();
    } else {
      console.error(
        'Failed to fetch user:',
        userResponse.status,
        await userResponse.text()
      );
    }

    return res.status(200).json({
      access_token: data.access_token,
      token_type: data.token_type,
      expires_in: data.expires_in,
      scope: data.scope,
      user,
    });

  } catch (error) {
    console.error('AUTH ERROR:', error);

    return res.status(500).json({
      error: 'Internal Server Error',
      details: error.message,
    });
  }
}
