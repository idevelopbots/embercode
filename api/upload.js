export default async function handler(req, res) {
  const apiKey = process.env.IMGBB_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "IMGBB_KEY not found"
    });
  }

  const formData = req.body;

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${apiKey}`,
    {
      method: "POST",
      body: formData
    }
  );

  const data = await response.json();

  return res.status(response.status).json(data);
}
