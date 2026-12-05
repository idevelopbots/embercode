// Vercel serverless function: POST /api/imgbb (this file lives at api/imgbb.js)
// Receives the raw image bytes, uploads them to ImgBB, and returns the link.
// The API key never reaches the browser. Set it in Vercel as ImageHostKey.

const MAX_BYTES = 4 * 1024 * 1024; // Vercel limits request bodies to about 4.5 MB

async function readBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const fail = (res, status, message) =>
  res.status(status).json({ success: false, error: { message } });

module.exports = async (req, res) => {
  // Visiting /api/imgbb in a browser shows this status page (never the key itself).
  if (req.method === 'GET') {
    const k = (process.env.ImageHostKey || '').trim();
    return res.status(200).json({
      success: true,
      message: 'Upload function is running',
      keyConfigured: k.length > 0,
      keyLength: k.length,
      node: process.version,
      fetchAvailable: typeof fetch === 'function'
    });
  }
  if (req.method !== 'POST') return fail(res, 405, 'Use POST');

  const key = (process.env.ImageHostKey || '').trim();
  if (!key) return fail(res, 500, 'Server is missing the ImageHostKey environment variable');

  try {
    const body = await readBody(req);
    if (!body.length) return fail(res, 400, 'No image received');
    if (body.length > MAX_BYTES) return fail(res, 413, 'Image is larger than 4 MB');

    const r = await fetch('https://api.imgbb.com/1/upload?key=' + encodeURIComponent(key), {
      method: 'POST',
      body: new URLSearchParams({ image: body.toString('base64') })
    });
    const json = await r.json().catch(() => ({}));

    if (!r.ok || !json.success) {
      const msg = json.error?.message || 'ImgBB upload failed';
      return fail(res, r.status >= 400 ? r.status : 502, msg);
    }
    return res.status(200).json({ success: true, data: { url: json.data.url } });
  } catch (e) {
    return fail(res, 500, 'Upload failed: ' + e.message);
  }
};
