
module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  const apiUrl = process.env.PHONE_USERS_API_URL;
  const apiToken = process.env.API_TOKEN;
  const userToken = req.headers["x-user-token"];

  if (!apiUrl || !apiToken || !userToken) {
    return res.status(500).json({
      success: false,
      message: "Server configuration is incomplete"
    });
  }

  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${apiToken}`,
        "x-user-token": userToken
      }
    });

    const result = await response.json();

    return res.status(response.status).json(result);

  } catch (error) {
    console.error("Users API error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Could not connect to users server"
    });
  }
};
