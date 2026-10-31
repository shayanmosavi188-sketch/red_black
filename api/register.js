
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  const apiUrl = process.env.PHONE_API_URL;
  const apiToken = process.env.API_TOKEN;

  if (!apiUrl || !apiToken) {
    return res.status(500).json({
      success: false,
      message: "Server configuration is incomplete"
    });
  }

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiToken}`
      },
      body: JSON.stringify(req.body || {})
    });

    const result = await response.json();

    return res.status(response.status).json(result);

  } catch (error) {
    console.error("Phone API error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Could not connect to registration server"
    });
  }
};
