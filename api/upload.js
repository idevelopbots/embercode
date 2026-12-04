export default async function handler(req, res) {
  return res.json({
    hasKey: !!process.env.IMGBB_KEY,
    keyLength: process.env.IMGBB_KEY?.length || 0
  });
}
