// ==============================
// فایل موقت برای پیدا کردن علت ۵۰۰
// بعد از رفع مشکل حتماً پاکش کن (api/debug.js)
// ==============================

async function check(name, loader) {
  try {
    await loader();
    return "ok";
  } catch (error) {
    return String((error && error.message) || error).slice(0, 400);
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const results = {};

  results["lib/session.js"] = await check("session", () => import("../lib/session.js"));
  results["lib/sessionAuth.js"] = await check("sessionAuth", () => import("../lib/sessionAuth.js"));
  results["lib/firebaseAdmin.js"] = await check("firebaseAdmin", () => import("../lib/firebaseAdmin.js"));
  results["lib/rateLimit.js"] = await check("rateLimit", () => import("../lib/rateLimit.js"));
  results["lib/inviteAnswers.js"] = await check("inviteAnswers", () => import("../lib/inviteAnswers.js"));
  results["lib/invite.js"] = await check("invite", () => import("../lib/invite.js"));

  results["api/me.js"] = await check("me", () => import("./me.js"));
  results["api/login.js"] = await check("login", () => import("./login.js"));
  results["api/register.js"] = await check("register", () => import("./register.js"));
  results["api/preferences.js"] = await check("preferences", () => import("./preferences.js"));
  results["api/profile.js"] = await check("profile", () => import("./profile.js"));
  results["api/users.js"] = await check("users", () => import("./users.js"));
  results["api/chat.js"] = await check("chat", () => import("./chat.js"));

  // فقط وضعیت متغیرها؛ هیچ مقدار محرمانه‌ای نشون داده نمی‌شه
  const env = {
    node: process.version,
    SESSION_SECRET_set: Boolean(process.env.SESSION_SECRET),
    SESSION_SECRET_length_ok: (process.env.SESSION_SECRET || "").length >= 32,
    FIREBASE_SERVICE_ACCOUNT_set: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT)
  };

  const rawAccount = process.env.FIREBASE_SERVICE_ACCOUNT || "";
  const trimmedAccount = rawAccount.trim();

  // فقط شکل کلی مقدار (طول، اولین و آخرین کاراکتر)؛ محتوای محرمانه نشون داده نمی‌شه
  env.FIREBASE_SERVICE_ACCOUNT_length = rawAccount.length;
  env.FIREBASE_SERVICE_ACCOUNT_first_char = trimmedAccount.charAt(0);
  env.FIREBASE_SERVICE_ACCOUNT_last_char = trimmedAccount.charAt(trimmedAccount.length - 1);

  try {
    const account = JSON.parse(rawAccount);

    env.FIREBASE_SERVICE_ACCOUNT_valid_json = true;
    env.FIREBASE_SERVICE_ACCOUNT_has_private_key = Boolean(account.private_key);
    env.FIREBASE_SERVICE_ACCOUNT_has_client_email = Boolean(account.client_email);
  } catch (error) {
    env.FIREBASE_SERVICE_ACCOUNT_valid_json = false;

    // متن خطای JSON.parse فقط موقعیت مشکل رو می‌گه
    env.FIREBASE_SERVICE_ACCOUNT_parse_error = String(error.message || error)
      .replace(/"[^"]{12,}"/g, '"..."')
      .slice(0, 160);
  }

  return res.status(200).json({ env, modules: results });
}
