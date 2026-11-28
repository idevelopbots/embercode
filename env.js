// PUBLIC settings only. Anything in this file can be read by every visitor.
// Never put your ImgBB key here; it lives in Vercel's Environment Variables.
window.ENV = {
  UPLOAD_URL: "/api/upload"
};// PUBLIC settings only. Anything in this file can be read by every visitor.
// Never put your ImgBB key here; it lives in the upload proxy as a secret.
window.ENV = {
  UPLOAD_URL: "https://cardinal-upload.YOUR-SUBDOMAIN.workers.dev"
};
