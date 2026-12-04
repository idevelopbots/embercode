// =====================
// ImgBB Upload Helper
// =====================

async function uploadImage(file) {
  const { IMGBB_API_KEY, IMGBB_ENDPOINT } = window.ENV || {};

  if (!IMGBB_API_KEY) {
    throw new Error("Missing IMGBB_API_KEY in env.js");
  }

  if (!IMGBB_ENDPOINT) {
    throw new Error("Missing IMGBB_ENDPOINT in env.js");
  }

  if (!file) {
    throw new Error("Please select an image");
  }

  if (!file.type || !file.type.startsWith("image/")) {
    throw new Error("Selected file is not an image");
  }

  if (file.size > 32 * 1024 * 1024) {
    throw new Error("Image exceeds 32 MB limit");
  }

  // Convert to Base64 (recommended for ImgBB)
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result;

      if (!result) {
        reject(new Error("Failed to read image"));
        return;
      }

      resolve(result.split(",")[1]);
    };

    reader.onerror = () => reject(new Error("Failed to read image"));

    reader.readAsDataURL(file);
  });

  const formData = new FormData();
  formData.append("key", IMGBB_API_KEY);
  formData.append("image", base64);

  let response;

  try {
    response = await fetch(IMGBB_ENDPOINT, {
      method: "POST",
      body: formData
    });
  } catch (err) {
    throw new Error("Network error. Check your connection.");
  }

  const text = await response.text();

  let json;

  try {
    json = JSON.parse(text);
  } catch {
    console.error("Non-JSON response:", text);
    throw new Error("Invalid server response");
  }

  console.log("ImgBB response:", json);

  if (!response.ok || !json.success) {
    throw new Error(
      json?.error?.message ||
      json?.error?.error ||
      `HTTP ${response.status}`
    );
  }

  // Direct image URL
  return json.data.url;
}

// =====================
// Button Upload Wrapper
// =====================

async function upload(file, btn) {
  const originalText = btn?.textContent || "";

  try {
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Uploading...";
    }

    const imageUrl = await uploadImage(file);

    if (typeof toast === "function") {
      toast("Image uploaded successfully");
    }

    console.log("Uploaded URL:", imageUrl);

    return imageUrl;
  } catch (err) {
    console.error("Upload failed:", err);

    if (typeof toast === "function") {
      toast(`Upload failed: ${err.message}`);
    }

    return null;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
}

async function uploadImage(file) {
    const { IMGBB_API_KEY, IMGBB_ENDPOINT } = window.ENV || {};

    console.log("ENV:", window.ENV);

    if (!IMGBB_API_KEY) {
        throw new Error("Missing IMGBB_API_KEY");
    }

    const formData = new FormData();

    formData.append("key", IMGBB_API_KEY);
    formData.append("image", file);

    const response = await fetch(
        IMGBB_ENDPOINT || "https://api.imgbb.com/1/upload",
        {
            method: "POST",
            body: formData
        }
    );

    const text = await response.text();

    console.log("Status:", response.status);
    console.log("Raw Response:", text);

    let data;

    try {
        data = JSON.parse(text);
    } catch {
        throw new Error("Server returned invalid JSON");
    }

    if (!response.ok || !data.success) {
        throw new Error(
            data?.error?.message ||
            JSON.stringify(data) ||
            `HTTP ${response.status}`
        );
    }

    return data.data.url;
}


console.log("API Key:", IMGBB_API_KEY);
