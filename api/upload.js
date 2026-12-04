export default async function handler(req, res) {
  try {
    const apiKey = process.env.IMGBB_KEY;

    if (!apiKey) {
      return res.status(500).json({
        message: 'IMGBB_KEY missing'
      });
    }

    const chunks = [];

    for await (const chunk of req) {
      chunks.push(chunk);
    }

    const body = Buffer.concat(chunks);

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': req.headers['content-type']
        },
        body
      }
    );

    const data = await response.json();

    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({
      message: err.message
    });
  }
}
