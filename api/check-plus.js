import { requirePlus } from './plus.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const auth = await requirePlus(req, res);
  if (!auth) return; // requirePlus already sent the 401/403
  return res.status(200).json({ ok: true, user: auth.user ?? null });
}
