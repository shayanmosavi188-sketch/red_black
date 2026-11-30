// ==============================
// فایل موقت برای پیدا کردن علت خطا
// بعد از رفع مشکل حتماً پاکش کن (api/debug.js)
// ==============================

async function check(loader) {
  try {
    const value = await loader();
    return value === undefined ? "ok" : value;
  } catch (error) {
    return "ERROR: " + String((error && error.message) || error).slice(0, 300);
  }
}

// اجرای واقعی یک تابع api با درخواست ساختگی و گرفتن جواب و خطاهای داخلش
async function runHandler(loader, request) {
  const logged = [];
  const originalError = console.error;

  console.error = (...args) => {
    logged.push(
      args
        .map((item) => (item && item.message ? item.message : String(item)))
        .join(" ")
        .slice(0, 300)
    );
  };

  try {
    const module = await loader();

    const outcome = await new Promise((resolve) => {
      const res = {
        code: 200,
        headers: {},
        setHeader(name, value) { this.headers[name] = value; },
        status(code) { this.code = code; return this; },
        json(body) { resolve({ status: this.code, message: body && body.message }); return this; }
      };

      Promise.resolve(module.default(request, res)).catch((error) => {
        resolve({ status: "THROWN", message: String(error && error.message).slice(0, 300) });
      });
    });

    return { ...outcome, internalErrors: logged };
  } catch (error) {
    return { status: "LOAD_FAILED", message: String((error && error.message) || error).slice(0, 300) };
  } finally {
    console.error = originalError;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // ---------- ۱) بالا آمدن فایل‌ها ----------
  const modules = {};

  modules["lib/session.js"] = await check(() => import("../lib/session.js"));
  modules["lib/sessionAuth.js"] = await check(() => import("../lib/sessionAuth.js"));
  modules["lib/firebaseAdmin.js"] = await check(() => import("../lib/firebaseAdmin.js"));
  modules["lib/rateLimit.js"] = await check(() => import("../lib/rateLimit.js"));
  modules["lib/inviteAnswers.js"] = await check(() => import("../lib/inviteAnswers.js"));
  modules["lib/invite.js"] = await check(() => import("../lib/invite.js"));
  modules["api/me.js"] = await check(() => import("./me.js"));
  modules["api/login.js"] = await check(() => import("./login.js"));
  modules["api/register.js"] = await check(() => import("./register.js"));
  modules["api/preferences.js"] = await check(() => import("./preferences.js"));
  modules["api/profile.js"] = await check(() => import("./profile.js"));
  modules["api/users.js"] = await check(() => import("./users.js"));
  modules["api/chat.js"] = await check(() => import("./chat.js"));

  // ---------- ۲) متغیرهای محیطی (فقط وضعیت) ----------
  const env = {
    node: process.version,
    SESSION_SECRET_length_ok: (process.env.SESSION_SECRET || "").length >= 32,
    FIREBASE_SERVICE_ACCOUNT_set: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT)
  };

  try {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "");

    env.FIREBASE_SERVICE_ACCOUNT_valid_json = true;
    env.project_id = account.project_id || null;
  } catch (error) {
    env.FIREBASE_SERVICE_ACCOUNT_valid_json = false;
  }

  // ---------- ۳) تست واقعی بخش‌هایی که ورود و ثبت‌نام استفاده می‌کنن ----------
  const runtime = {};

  runtime.session_token = await check(async () => {
    const session = await import("../lib/session.js");
    const token = session.createSessionToken("debug-user");
    return session.verifySessionToken(token) ? "ok" : "ERROR: token not verified";
  });

  runtime.bcrypt = await check(async () => {
    const bcrypt = (await import("bcryptjs")).default;
    const hash = await bcrypt.hash("debug", 10);
    return (await bcrypt.compare("debug", hash)) ? "ok" : "ERROR: compare failed";
  });

  runtime.firestore_read = await check(async () => {
    const { adminDb } = await import("../lib/firebaseAdmin.js");
    const snapshot = await adminDb.collection("phoneCredentials").limit(1).get();
    return "ok (docs: " + snapshot.size + ")";
  });

  runtime.firestore_write = await check(async () => {
    const { adminDb } = await import("../lib/firebaseAdmin.js");
    const ref = adminDb.collection("rateLimits").doc("debug_probe");
    await ref.set({ probe: true });
    await ref.delete();
    return "ok";
  });

  runtime.rate_limit = await check(async () => {
    const limiter = await import("../lib/rateLimit.js");
    await limiter.recordAttempt("debug_key", 1000);
    const blocked = await limiter.isBlocked("debug_key", 1, 1000);
    await limiter.clearAttempts("debug_key");
    return blocked ? "ok" : "ERROR: counter did not increase";
  });

  // اجرای واقعی تابع ورود با شماره‌ای که وجود نداره: جواب درست ۴۰۱ است
  runtime.login_with_unknown_phone = await runHandler(() => import("./login.js"), {
    method: "POST",
    headers: {},
    query: {},
    body: { phone: "09120000000", password: "debug-password" }
  });

  return res.status(200).json({ env, modules, runtime });
}
