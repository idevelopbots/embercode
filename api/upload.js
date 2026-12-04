// Image uploading. Sends the image to /api/upload (api/upload.js on Vercel),
// which adds the ImgBB key on the server. Requires env.js to be loaded first.

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// Uploads a File and resolves with the hosted image URL. Throws on failure.
async function uploadImage(file) {
  const endpoint = (window.ENV && window.ENV.UPLOAD_ENDPOINT) || '/api/upload';
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose an image file');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('Image is larger than 4 MB');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.error?.message || 'Upload failed (' + res.status + ')');
  return json.data.url;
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
    if (typeof toast === 'function') toast('Upload failed: ' + e.message);
    return null;
  } finally {
    if (btn) { btn.textContent = old; btn.disabled = false; }
  }
}
