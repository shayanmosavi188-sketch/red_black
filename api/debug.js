// ==============================
// فایل موقت برای پیدا کردن علت خطا
// بعد از رفع مشکل حتماً پاکش کن (api/debug.js)
//
// /api/debug                  → بالا آمدن فایل‌ها و متغیرها (بدون اتصال به دیتابیس)
// /api/debug?only=<اسم تست>   → فقط همون تست (اگه تابع بمیره، همون تست مقصره)
// تست‌ها: session_token, bcrypt, firestore_read, firestore_write, rate_limit, login
// /api/debug?only=ranking | incoming | challenge_modules | matching_modules  → بررسی توابع چالش و matching
// /api/debug?only=cookie     → آیا مرورگر کوکی ورود رو می‌فرسته و معتبره؟ (بعد از ورود باز کن)
// ==============================

function describe(value) {
  return String((value && value.message) || value).slice(0, 300);
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("TIMEOUT after " + ms + "ms")), ms)
    )
  ]);
}

async function check(loader) {
  try {
    const value = await loader();
    return value === undefined ? "ok" : value;
  } catch (error) {
    return "ERROR: " + describe(error);
  }
}

// اجرای واقعی تابع ورود با درخواست ساختگی
async function runLogin() {
  const logged = [];
  const originalError = console.error;

  console.error = (...args) => {
    logged.push(args.map(describe).join(" ").slice(0, 300));
  };

  try {
    const module = await import("./login.js");

    const outcome = await new Promise((resolve) => {
      const res = {
        code: 200,
        setHeader() {},
        status(code) { this.code = code; return this; },
        json(body) { resolve({ status: this.code, message: body && body.message }); return this; }
      };

      Promise.resolve(
        module.default(
          {
            method: "POST",
            headers: {},
            query: {},
            body: { phone: "09120000000", password: "debug-password" }
          },
          res
        )
      ).catch((error) => resolve({ status: "THROWN", message: describe(error) }));
    });

    return { ...outcome, internalErrors: logged };
  } finally {
    console.error = originalError;
  }
}

// اجرای واقعی یک تابع api با کوکی نشست ساختگی و گرفتن خطای داخلی (با چند خط اول stack)
async function runApi(importer, query = {}) {
  const logged = [];
  const originalError = console.error;

  console.error = (...args) => {
    logged.push(
      args
        .map((item) =>
          item && item.stack
            ? String(item.stack).split("\n").slice(0, 3).join(" | ")
            : describe(item)
        )
        .join(" ")
        .slice(0, 500)
    );
  };

  try {
    const module = await importer();
    const session = await import("../lib/session.js");

    const outcome = await new Promise((resolve) => {
      const res = {
        code: 200,
        setHeader() {},
        status(code) { this.code = code; return this; },
        json(body) { resolve({ status: this.code, message: body && body.message }); return this; }
      };

      Promise.resolve(
        module.default(
          {
            method: "GET",
            headers: { authorization: "Bearer " + session.createSessionToken("debug-user") },
            query,
            body: {}
          },
          res
        )
      ).catch((error) => resolve({ status: "THROWN", message: describe(error) }));
    });

    return { ...outcome, internalErrors: logged };
  } finally {
    console.error = originalError;
  }
}

// هر ایمپورت باید با مسیر ثابت نوشته بشه تا Vercel فایل رو توی بسته‌ی همین تابع بذاره
async function importAll(loaders) {
  const out = {};

  for (const [name, loader] of Object.entries(loaders)) {
    out[name] = await check(loader);
  }

  return out;
}

const tests = {
  session_token: async () => {
    const session = await import("../lib/session.js");
    const token = session.createSessionToken("debug-user");
    return session.verifySessionToken(token) ? "ok" : "ERROR: token not verified";
  },

  bcrypt: async () => {
    const bcrypt = (await import("bcryptjs")).default;
    const hash = await bcrypt.hash("debug", 10);
    return (await bcrypt.compare("debug", hash)) ? "ok" : "ERROR: compare failed";
  },

  firestore_read: async () => {
    const { adminDb } = await import("../lib/firebaseAdmin.js");
    const snapshot = await adminDb.collection("phoneCredentials").limit(1).get();
    return "ok (docs: " + snapshot.size + ")";
  },

  firestore_write: async () => {
    const { adminDb } = await import("../lib/firebaseAdmin.js");
    const ref = adminDb.collection("rateLimits").doc("debug_probe");
    await ref.set({ probe: true });
    await ref.delete();
    return "ok";
  },

  rate_limit: async () => {
    const limiter = await import("../lib/rateLimit.js");
    await limiter.recordAttempt("debug_key", 1000);
    const blocked = await limiter.isBlocked("debug_key", 1, 1000);
    await limiter.clearAttempts("debug_key");
    return blocked ? "ok" : "ERROR: counter did not increase";
  },

  login: runLogin,

  ranking: () => runApi(() => import("../lib/matching/ranking.js")),

  incoming: () => runApi(() => import("../lib/challenge/incoming.js")),

  matching_modules: () =>
    importAll({
      "lib/matching/event.js": () => import("../lib/matching/event.js"),
      "lib/matching/ranking.js": () => import("../lib/matching/ranking.js"),
      "api/matching/[action].js": () => import("./matching/[action].js")
    }),

  challenge_modules: () =>
    importAll({
      "lib/challenge/advance.js": () => import("../lib/challenge/advance.js"),
      "lib/challenge/answer.js": () => import("../lib/challenge/answer.js"),
      "lib/challenge/create.js": () => import("../lib/challenge/create.js"),
      "lib/challenge/incoming.js": () => import("../lib/challenge/incoming.js"),
      "lib/challenge/respond.js": () => import("../lib/challenge/respond.js"),
      "lib/challenge/result.js": () => import("../lib/challenge/result.js"),
      "lib/challenge/room.js": () => import("../lib/challenge/room.js"),
      "lib/challenge/state.js": () => import("../lib/challenge/state.js"),
      "api/challenge/[action].js": () => import("./challenge/[action].js")
    })
};

// بررسی کوکی نشست؛ فقط اسم کوکی‌ها و وضعیت اعتبار نشون داده می‌شه، نه مقدارها
async function inspectCookie(req) {
  const session = await import("../lib/session.js");

  const header = req.headers.cookie || "";

  const names = header
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter(Boolean);

  const raw = session.getSessionToken(req);

  return {
    host: req.headers.host || null,
    protocol: req.headers["x-forwarded-proto"] || null,
    cookie_names_received: names,
    session_cookie_present: Boolean(raw),
    session_cookie_valid: Boolean(raw && session.verifySessionToken(raw))
  };
}

async function checkModules() {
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

  return modules;
}

function readEnv() {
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

  return env;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // خطاهای ناهمگامی که معمولاً تابع رو می‌کشن اینجا ثبت می‌شن، نه اینکه تابع بمیره
  const unhandled = [];
  const onRejection = (reason) => unhandled.push("unhandledRejection: " + describe(reason));
  const onException = (error) => unhandled.push("uncaughtException: " + describe(error));

  process.on("unhandledRejection", onRejection);
  process.on("uncaughtException", onException);

  try {
    const only = Array.isArray(req.query && req.query.only)
      ? req.query.only[0]
      : req.query && req.query.only;

    const result = { env: readEnv() };

    if (!only) {
      result.modules = await checkModules();
      result.hint = "برای تست‌های واقعی: /api/debug?only=" + Object.keys(tests).join(" یا ");
    } else if (only === "cookie") {
      result.test = "cookie";
      result.result = await check(() => inspectCookie(req));
    } else if (Object.prototype.hasOwnProperty.call(tests, only)) {
      result.test = only;

      try {
        result.result = await withTimeout(tests[only](), 8000);
      } catch (error) {
        result.result = "ERROR: " + describe(error);
      }
    } else {
      result.result = "تست ناشناخته. گزینه‌ها: " + Object.keys(tests).join(", ");
    }

    // کمی صبر تا خطاهای ناهمگام عقب‌افتاده هم ثبت بشن
    await new Promise((resolve) => setTimeout(resolve, 600));

    result.unhandled = unhandled;

    return res.status(200).json(result);
  } finally {
    process.off("unhandledRejection", onRejection);
    process.off("uncaughtException", onException);
  }
  }
