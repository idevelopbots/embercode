// Vercel Edge Function: /api/upload
export const config = { runtime: 'edge' };

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

const reply = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { 
    status, 
    headers: { 
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*', // Add CORS if needed
    } 
  });

export default async function handler(req) {
  if (req.method !== 'POST') {
    return reply({ error: 'Method not allowed' }, 405);
  }

  try {
    const key = process.env.IMGBB_KEY;
    if (!key) {
      console.error('IMGBB_KEY not configured');
      return reply({ error: 'Server not configured' }, 500);
    }

    // Parse form data with better error handling
    let file;
    try {
      const form = await req.formData();
      file = form.get('image');
    } catch (err) {
      console.error('Failed to parse form data:', err);
      return reply({ error: 'Invalid request format' }, 400);
    }

    if (!file || typeof file === 'string') {
      return reply({ error: 'No image provided' }, 400);
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return reply({ error: 'File must be an image' }, 415);
    }

    // Check file size
    if (file.size > MAX_BYTES) {
      return reply({ error: 'Image is larger than 4 MB' }, 413);
    }

    // Prepare ImgBB upload
    const body = new FormData();
    body.append('image', file);
    
    let url = 'https://api.imgbb.com/1/upload?key=' + encodeURIComponent(key);
    if (process.env.EXPIRATION) {
      url += '&expiration=' + encodeURIComponent(process.env.EXPIRATION);
    }

    // Upload to ImgBB with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

    try {
      const res = await fetch(url, { 
        method: 'POST', 
        body,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errorText = await res.text().catch(() => '');
        console.error('ImgBB API error:', res.status, errorText);
        return reply({ error: 'Upload failed', details: res.status }, 502);
      }

      const out = await res.json();
      
      if (!out.success || !out.data?.url) {
        console.error('ImgBB response missing URL:', out);
        return reply({ error: 'Upload failed - no URL returned' }, 502);
      }

      return reply({ url: out.data.url });
      
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      console.error('Fetch to ImgBB failed:', fetchErr);
      return reply({ error: 'Upload service unavailable' }, 502);
    }

  } catch (err) {
    console.error('Unexpected error in upload handler:', err);
    return reply({ error: 'Internal server error' }, 500);
  }
}
