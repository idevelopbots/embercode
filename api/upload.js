const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });

export default async function handler(request) {
  if (request.method !== 'POST') {
    return json(
      { success: false, error: { message: 'Use POST to upload an image.' } },
      405
    );
  }

  const apiKey = process.env.IMGBB_KEY;
  if (!apiKey) {
    return json(
      { success: false, error: { message: 'The server is missing IMGBB_KEY.' } },
      500
    );
  }

  if (!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data')) {
    return json(
      { success: false, error: { message: 'Expected a multipart/form-data upload.' } },
      415
    );
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return json(
      { success: false, error: { message: 'Could not read the uploaded form data.' } },
      400
    );
  }

  const file = form.get('image');
  if (!file || typeof file.arrayBuffer !== 'function') {
    return json(
      { success: false, error: { message: 'No image file was provided in the "image" field.' } },
      400
    );
  }

  const imgbbForm = new FormData();
  imgbbForm.set('key', apiKey);
  imgbbForm.set('image', file, file.name || 'upload');

  let upstream;
  try {
    upstream = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      body: imgbbForm
    });
  } catch {
    return json(
      { success: false, error: { message: 'Could not connect to ImgBB. Please try again.' } },
      502
    );
  }

  let payload;
  try {
    payload = await upstream.json();
  } catch {
    return json(
      {
        success: false,
        error: {
          message: `ImgBB returned an unreadable response (HTTP ${upstream.status}).`
        }
      },
      502
    );
  }

  // Pass through ImgBB's JSON and status so the frontend can show its error message.
  return json(payload, upstream.status);
}
