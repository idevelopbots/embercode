export default async function handler(req, res) {
  // ... existing CORS and validation code ...

  try {
    const { code } = req.body;
    // ... existing token exchange code ...

    const response = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Discord API Error',
        details: data.error_description || data.error,
      });
    }

    // ✅ NEW: Verify the token and get user info HERE
    const userResponse = await fetch('https://discord.com/api/oauth2/@me', {
      headers: { Authorization: `Bearer ${data.access_token}` }
    });

    let userInfo = null;
    if (userResponse.ok) {
      userInfo = await userResponse.json();
    }

    // Return both token AND user info
    return res.status(200).json({
      access_token: data.access_token,
      token_type: data.token_type,
      expires_in: data.expires_in,
      scope: data.scope,
      user: userInfo?.user  // ✅ Include user data
    });

  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
}
