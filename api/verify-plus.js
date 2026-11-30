export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Not signed in', code: 'session_expired' });
  }

  try {
    const response = await fetch('https://discord.com/api/oauth2/@me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!response.ok) {
      return res.status(401).json({ error: 'Invalid or expired token', code: 'session_expired' });
    }

    const info = await response.json();
    
    // Check if token belongs to your app
    if (!info.user || info.application?.id !== process.env.CLIENT_ID) {
      return res.status(401).json({ error: 'Invalid token', code: 'session_expired' });
    }

    return res.status(200).json({ ok: true, user: info.user });
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
}
