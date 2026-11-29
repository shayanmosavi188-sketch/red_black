import crypto from "node:crypto";

// ==============================
// نشست (Session) بدون فایربیس سمت مرورگر
// (عمداً بدون بک‌تیک و ${...} نوشته شده تا موقع کپی از چت خراب نشه)
// کاربر یه کوکی امضاشده می‌گیره و سرور با کلید محرمانه تأییدش می‌کنه
// ==============================

const COOKIE_NAME = "rb_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // ۳۰ روز
const COOKIE_FLAGS = "; HttpOnly; Secure; SameSite=Lax; Path=/";

function getSecret() {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET تنظیم نشده یا کوتاه‌تر از ۳۲ کاراکتره.");
  }

  return secret;
}

function sign(data) {
  return crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
}

export function createSessionToken(uid) {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS
    })
  ).toString("base64url");

  return payload + "." + sign(payload);
}

export function verifySessionToken(token) {
  if (typeof token !== "string") return null;

  const parts = token.split(".");

  if (parts.length !== 2) return null;

  const [payload, signature] = parts;

  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(payload));

  if (
    given.length !== expected.length ||
    !crypto.timingSafeEqual(given, expected)
  ) {
    return null;
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      typeof data.uid !== "string" ||
      !data.uid ||
      typeof data.exp !== "number" ||
      data.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return { uid: data.uid };
  } catch (error) {
    return null;
  }
}

function parseCookies(header = "") {
  const cookies = {};

  header.split(";").forEach(part => {
    const index = part.indexOf("=");

    if (index === -1) return;

    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();

    if (name) cookies[name] = value;
  });

  return cookies;
}

export function setSessionCookie(res, uid) {
  const token = createSessionToken(uid);

  res.setHeader(
    "Set-Cookie",
    COOKIE_NAME + "=" + token + COOKIE_FLAGS + "; Max-Age=" + MAX_AGE_SECONDS
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    COOKIE_NAME + "=" + COOKIE_FLAGS + "; Max-Age=0"
  );
}

// توکن خام نشست از کوکی (یا null)
export function getSessionToken(req) {
  const cookies = parseCookies(req.headers.cookie || "");

  return cookies[COOKIE_NAME] || null;
}

// موقت: برای توابعی که هنوز Authorization: Bearer می‌خونن.
// اگه هدر نیومده باشه و کوکی معتبر باشه، توکن نشست رو توی هدر می‌ذاره
// (lib/sessionAuth.js همین توکن رو می‌شناسه). بعد از مهاجرت همه‌ی توابع حذف می‌شه.
export function attachSessionToHeaders(req) {
  if (req.headers.authorization) return;

  const token = getSessionToken(req);

  if (token && verifySessionToken(token)) {
    req.headers.authorization = "Bearer " + token;
  }
}

// شناسه‌ی کاربر از کوکی (یا null)
export function getSessionUid(req) {
  const cookies = parseCookies(req.headers.cookie || "");
  const session = verifySessionToken(cookies[COOKIE_NAME]);

  return session ? session.uid : null;
}

// برای توابع api: اگه وارد نشده باشه خودش جواب ۴۰۱ می‌ده
export function requireUid(req, res) {
  const uid = getSessionUid(req);

  if (!uid) {
    res.status(401).json({
      success: false,
      message: "احراز هویت انجام نشد."
    });

    return null;
  }

  return uid;
}
