export default async function handler(req, res) {
    // Enable CORS for local testing if needed, though Vercel usually handles it
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { code } = req.body;

        if (!code) {
            console.error('[AUTH] No code provided in request body');
            return res.status(400).json({ error: 'No code provided' });
        }

        // 1. CHECK ENVIRONMENT VARIABLES
        const clientId = process.env.CLIENT_ID;
        const clientSecret = process.env.CLIENT_SECRET;
        // Use the custom domain you confirmed!
        const redirectUri = process.env.REDIRECT_URI || 'https://cardinal-bot.vercel.app/plus.html';

        console.log('[AUTH] Attempting token exchange...');
        console.log('[AUTH] Client ID:', clientId ? 'Set' : 'MISSING');
        console.log('[AUTH] Client Secret:', clientSecret ? 'Set' : 'MISSING');
        console.log('[AUTH] Redirect URI:', redirectUri);

        if (!clientId || !clientSecret) {
            console.error('[AUTH] CRITICAL: Missing Environment Variables!');
            return res.status(500).json({ error: 'Server configuration error: Missing credentials' });
        }

        // 2. EXCHANGE CODE FOR TOKEN
        const params = new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: redirectUri,
        });

        const response = await fetch('https://discord.com/api/oauth2/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('[AUTH] Discord API Error:', response.status, data);
            // Return specific error to frontend for debugging
            return res.status(response.status).json({
                error: 'Discord API Error',
                details: data.error_description || data.error,
                status: response.status
            });
        }

        console.log('[AUTH] Success! Token acquired.');
        return res.status(200).json(data);

    } catch (error) {
        console.error('[AUTH] Unhandled Exception:', error);
        return res.status(500).json({ error: 'Internal Server Error', details: error.message });
    }
}
