// Image uploading (ImgBB). Requires env.js to be loaded first.

// Uploads a File and resolves with the hosted image URL. Throws on failure.
async function uploadImage(file) {
  const { IMGBB_API_KEY, IMGBB_ENDPOINT } = window.ENV || {};
  if (!IMGBB_API_KEY || !IMGBB_ENDPOINT) throw new Error('Missing upload settings in env.js');
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose an image file');
  if (file.size > 32 * 1024 * 1024) throw new Error('Image is larger than 32 MB');

  // ImgBB expects the key as a query parameter; only the image goes in the body.
  const url = IMGBB_ENDPOINT + '?key=' + encodeURIComponent(IMGBB_API_KEY.trim());
  const fd = new FormData();
  fd.append('image', file);

  const res = await fetch(url, { method: 'POST', body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    if (json.error?.code === 100) {
      const k = IMGBB_API_KEY.trim();
      const shown = k.slice(0, 4) + '...' + k.slice(-4) + ' (' + k.length + ' characters)';
      throw new Error('ImgBB rejected the API key ' + shown + '. Check IMGBB_API_KEY in env.js');
    }
    throw new Error(json.error?.message || 'Upload failed');
  }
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
