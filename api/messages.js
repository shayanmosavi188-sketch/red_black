
module.exports = async (req, res) => {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  const apiUrl = process.env.PHONE_MESSAGES_API_URL;
  const apiToken = process.env.API_TOKEN;
  const userToken = req.headers["x-user-token"];

  if (!apiUrl || !apiToken || !userToken) {
    return res.status(500).json({
      success: false,
      message: "Server configuration is incomplete"
    });
  }

  try {
    const url = new URL(apiUrl);

    if (req.method === "GET" && req.url.includes("?")) {
      url.search = req.url.substring(req.url.indexOf("?"));
    }

    const headers = {
      "Authorization": `Bearer ${apiToken}`,
      "x-user-token": userToken
    };

    const options = {
      method: req.method,
      headers
    };

    if (req.method === "POST") {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(req.body || {});
    }

    const response = await fetch(url.toString(), options);
    const result = await response.json();

    return res.status(response.status).json(result);

  } catch (error) {
    console.error("Messages API error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Could not connect to messages server"
    });
  }
};
