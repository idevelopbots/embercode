// Image uploading. Sends the image to /api/upload (api/upload.js on Vercel),
// which adds the ImgBB key on the server. Requires env.js to be loaded first.

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel limits request bodies to about 4.5 MB
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|avif|heic|tiff?)$/i;

const isImageFile = f => !!f && ((f.type || '').startsWith('image/') || IMAGE_EXT.test(f.name || ''));

function canvasToBlob(canvas, type, quality) {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality));
}

// Shrinks an image that is too big for the server by lowering quality, then size.
async function fitToLimit(file) {
  if (file.size <= MAX_UPLOAD_BYTES) return file;
  if (file.type === 'image/gif') throw new Error('This GIF is larger than 4 MB. Use a smaller GIF or paste a link instead');
  if (typeof toast === 'function') toast('Resizing large image...');

  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error('Image is larger than 4 MB and could not be resized'); }

  const keepAlpha = file.type === 'image/png' || file.type === 'image/webp';
  const type = keepAlpha ? 'image/webp' : 'image/jpeg';
  let scale = 1, quality = 0.9;

  for (let i = 0; i < 12; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await canvasToBlob(canvas, type, quality);
    if (blob && blob.size <= MAX_UPLOAD_BYTES * 0.95) {
      const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
      return new File([blob], (file.name || 'image').replace(/\.[^.]+$/, '') + '.' + ext, { type: blob.type });
    }
    if (quality > 0.55) quality -= 0.15; else { scale *= 0.8; quality = 0.85; }
  }
  throw new Error('Image is too large even after resizing');
}

// Upload through our own server function (key stays on the server).
async function serverUpload(file, endpoint) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  let res, text;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: file,
      signal: ctrl.signal
    });
    text = await res.text();
  } catch (e) {
    const err = new Error(e.name === 'AbortError' ? 'The upload timed out' : 'Could not reach the upload service');
    err.fallback = e.name !== 'AbortError';
    throw err;
  } finally {
    clearTimeout(timer);
  }

  let json = {};
  try { json = JSON.parse(text); } catch { /* the server sent something that is not JSON */ }

  if (!res.ok || !json.success || !json.data || !json.data.url) {
    // When the server did not send our JSON (for example Vercel's own crash page), show what it said.
    const raw = (text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    console.error('Upload server response (' + res.status + '):', text);
    const err = new Error((json.error && json.error.message) ||
      (res.status === 404 || res.status === 405 ? 'Upload service not found. Deploy api/upload.js on Vercel, or set IMGBB_API_KEY in env.js' :
       res.status === 413 ? 'The image is too large for the server' :
       'Upload failed (' + res.status + ')' + (raw ? ': ' + raw : '')));
    err.fallback = res.status === 404 || res.status === 405;
    throw err;
  }
  return json.data.url;
}

// Upload straight to ImgBB from the browser (only used when IMGBB_API_KEY is set in env.js).
async function directUpload(file, key) {
  const fd = new FormData();
  fd.append('image', file);
  const res = await fetch('https://api.imgbb.com/1/upload?key=' + encodeURIComponent(key), { method: 'POST', body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    if (json.error && json.error.code === 100) throw new Error('ImgBB rejected the API key in env.js');
    throw new Error((json.error && json.error.message) || 'Upload failed (' + res.status + ')');
  }
  return json.data.url;
}

// Uploads a File and resolves with the hosted image URL. Throws on failure.
async function uploadImage(file) {
  const env = window.ENV || {};
  const endpoint = env.UPLOAD_ENDPOINT === undefined ? '/api/upload' : env.UPLOAD_ENDPOINT;
  const key = (env.IMGBB_API_KEY || '').trim();
  if (!isImageFile(file)) throw new Error('Please choose an image file');
  file = await fitToLimit(file);

  if (!endpoint) {
    if (!key) throw new Error('No upload method set. Check env.js');
    return directUpload(file, key);
  }
  try {
    return await serverUpload(file, endpoint);
  } catch (e) {
    if (key && e.fallback) return directUpload(file, key);
    throw e;
  }
}

// Button-friendly wrapper: shows progress on the button and a toast message.
// Resolves with the URL, or null if the upload failed.
async function upload(file, btn) {
  const old = btn ? btn.textContent : '';
  if (btn) { btn.textContent = 'Uploading...'; btn.disabled = true; }
  try {
    const url = await uploadImage(file);
    if (typeof toast === 'function') toast('Image uploaded');
    return url;
  } catch (e) {
    console.error('Upload error:', e.message);
    if (typeof toast === 'function') toast('Upload failed: ' + e.message, 8000);
    return null;
  } finally {
    if (btn) { btn.textContent = old; btn.disabled = false; }
  }
}
