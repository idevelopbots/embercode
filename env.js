// Site settings for the embed builder.
//
// RECOMMENDED (key stays hidden): leave IMGBB_API_KEY empty. Uploads go to
// /api/upload (api/upload.js), which reads the key from the Vercel environment
// variable ImageHostKey. This only works on the deployed Vercel site.
//
// QUICK MODE (key is visible to visitors): paste your ImgBB key into IMGBB_API_KEY.
// It is used when /api/upload is not available (for example when you open the files
// from your computer), or always if you set UPLOAD_ENDPOINT to ''.
window.ENV = {
  UPLOAD_ENDPOINT: '/api/upload',
};
