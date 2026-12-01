export default async function handler(req, res) {
  res.status(200).json({
    members: 0,
    active: 0,
    messages: 0,
    uptime: null
  });
}
