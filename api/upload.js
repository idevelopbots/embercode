// Vercel Edge Function: /api/upload
// Receives an image, adds the secret ImgBB key on the server, returns only the link.
export const config = { runtime: 'edge' };

const MAX_BYTES = 4 * 1024 * 1024; // Vercel's request limit is about 4.5 MB

const reply = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

export default async function handler(req) {
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  // Only accept requests coming from this same site
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return reply({ error: 'Forbidden' }, 403);

  const key = process.env.IMGBB_KEY;
  if (!key) return reply({ error: 'Server not configured' }, 500);

  const form = await req.formData().catch(() => null);
  const file = form && form.get('image');
  if (!file || typeof file === 'string') return reply({ error: 'No image provided' }, 400);
  if (!file.type.startsWith('image/')) return reply({ error: 'File must be an image' }, 415);
  if (file.size > MAX_BYTES) return reply({ error: 'Image is larger than 4 MB' }, 413);

  const body = new FormData();
  body.append('image', file);
  let url = 'https://api.imgbb.com/1/upload?key=f3c786ea43bc910523fddac3e1adeeb2' + encodeURIComponent(key);
  if (process.env.EXPIRATION) url += '&expiration=' + encodeURIComponent(process.env.EXPIRATION);

  const res = await fetch(url, { method: 'POST', body }).catch(() => null);
  const out = res ? await res.json().catch(() => ({})) : {};
  if (!res || !res.ok || !out.success) return reply({ error: 'Upload failed' }, 502);
  return reply({ url: out.data.url });
}
