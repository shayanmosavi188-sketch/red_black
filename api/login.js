import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";
import bcrypt from "bcryptjs";
import { setSessionCookie } from "../lib/session.js";
import {
  getClientKey,
  isBlocked,
  recordAttempt,
  clearAttempts
} from "../lib/rateLimit.js";

const WINDOW_MS = 15 * 60 * 1000; // ۱۵ دقیقه
const MAX_PHONE_FAILURES = 5; // برای هر شماره
const MAX_IP_FAILURES = 30; // برای هر آی‌پی (بیشتر، چون چند نفر ممکنه یه آی‌پی داشته باشن)

function normalizePhone(phone) {
  let value = String(phone || "").replace(/[\s()-]/g, "");

  if (/^09\d{9}$/.test(value)) {
    return "+98" + value.slice(1);
  }

  if (/^989\d{9}$/.test(value)) {
    return "+" + value;
  }

  if (/^\+989\d{9}$/.test(value)) {
    return value;
  }

  return null;
}

// وقتی شماره پیدا نشه، با یه هش ساختگی مقایسه می‌کنیم
// تا زمان جواب با «رمز اشتباه» یکی باشه و کسی نتونه شماره‌ها رو شناسایی کنه
let dummyHash = null;

async function getDummyHash() {
  if (!dummyHash) {
    dummyHash = await bcrypt.hash("dummy-password-for-timing", 12);
  }

  return dummyHash;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    const { phone, password } = req.body || {};
    const normalizedPhone = normalizePhone(phone);

    if (
      !normalizedPhone ||
      typeof password !== "string" ||
      password.length < 1 ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "شماره موبایل یا رمز عبور نامعتبر است."
      });
    }

    const phoneKey = `login_phone_${normalizedPhone}`;
    const ipKey = `login_ip_${getClientKey(req)}`;

    const blocked =
      (await isBlocked(phoneKey, MAX_PHONE_FAILURES, WINDOW_MS)) ||
      (await isBlocked(ipKey, MAX_IP_FAILURES, WINDOW_MS));

    if (blocked) {
      res.setHeader("Retry-After", String(WINDOW_MS / 1000));

      return res.status(429).json({
        success: false,
        message: "تلاش‌های ناموفق زیاد بود. چند دقیقه بعد دوباره تلاش کن."
      });
    }

    const credentialSnapshot = await adminDb
      .collection("phoneCredentials")
      .doc(normalizedPhone)
      .get();

    const credential = credentialSnapshot.exists
      ? credentialSnapshot.data()
      : null;

    const hashToCheck = credential?.passwordHash || (await getDummyHash());
    const passwordMatches = await bcrypt.compare(password, hashToCheck);

    if (!credential || !passwordMatches) {
      await Promise.all([
        recordAttempt(phoneKey, WINDOW_MS),
        recordAttempt(ipKey, WINDOW_MS)
      ]);

      return res.status(401).json({
        success: false,
        message: "شماره موبایل یا رمز عبور اشتباه است."
      });
    }

    await clearAttempts(phoneKey);

    // نشست: کوکی امضاشده (بدون نیاز به فایربیس سمت مرورگر)
    setSessionCookie(res, credential.uid);

    // موقت: تا وقتی همه‌ی صفحه‌ها از فایربیس سمت مرورگر جدا نشدن
    // (بعد از مهاجرت کامل، این بخش و adminAuth حذف می‌شن)
    const token = await adminAuth.createCustomToken(credential.uid);

    return res.status(200).json({
      success: true,
      message: "ورود موفقیت‌آمیز بود.",
      token
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "ورود انجام نشد. دوباره تلاش کنید."
    });
  }
}
