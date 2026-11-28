// Cloudflare Worker: receives an image from the embed builder, adds the secret
// ImgBB key on the server side, and returns only the hosted image link.
const MAX_BYTES = 5 * 1024 * 1024;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || ''),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };
    const reply = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
    if (!allowed.length || !allowed.includes(origin)) return reply({ error: 'Forbidden' }, 403);
    if (!env.IMGBB_KEY) return reply({ error: 'Server not configured' }, 500);

    const form = await req.formData().catch(() => null);
    const file = form && form.get('image');
    if (!file || typeof file === 'string') return reply({ error: 'No image provided' }, 400);
    if (!file.type.startsWith('image/')) return reply({ error: 'File must be an image' }, 415);
    if (file.size > MAX_BYTES) return reply({ error: 'Image is larger than 5 MB' }, 413);

    const body = new FormData();
    body.append('image', file);
    let url = 'https://api.imgbb.com/1/upload?key=a3f32b3d60c4999baf9d335644402329' + encodeURIComponent(env.IMGBB_KEY);
    if (env.EXPIRATION) url += '&expiration=' + encodeURIComponent(env.EXPIRATION); // seconds, 60 to 15552000

    const res = await fetch(url, { method: 'POST', body }).catch(() => null);
    const out = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok || !out.success) return reply({ error: 'Upload failed' }, 502);
    return reply({ url: out.data.url });
  },
};
