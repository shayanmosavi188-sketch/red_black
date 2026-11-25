import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";
import bcrypt from "bcryptjs";
import { FieldValue } from "firebase-admin/firestore";
import { setSessionCookie } from "../lib/session.js";
import { getClientKey, isBlocked, recordAttempt } from "../lib/rateLimit.js";

const MIN_AGE = 18;
const MAX_AGE = 120;

const REGISTER_WINDOW_MS = 60 * 60 * 1000; // ۱ ساعت
const MAX_REGISTRATIONS_PER_IP = 20; // بالا نگه داشته شده چون چند نفر ممکنه یه آی‌پی داشته باشن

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

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    const { firstName, userId, gender, age, phone, password } =
      req.body || {};

    const normalizedPhone = normalizePhone(phone);

    const normalizedUserId = String(userId || "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    const parsedAge = Number(age);

    if (
      typeof firstName !== "string" ||
      !firstName.trim() ||
      firstName.trim().length > 60 ||
      !/^[a-z0-9_]{3,30}$/.test(normalizedUserId) ||
      !["male", "female"].includes(gender) ||
      !normalizedPhone ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات واردشده معتبر نیست."
      });
    }

    // سن ۱۸+ باید سمت سرور چک بشه (کد مرورگر رو می‌شه دور زد)
    if (
      !Number.isInteger(parsedAge) ||
      parsedAge < MIN_AGE ||
      parsedAge > MAX_AGE
    ) {
      return res.status(400).json({
        success: false,
        message: `این اپ فقط برای ${MIN_AGE} سال به بالاست.`
      });
    }

    // bcrypt فقط ۷۲ بایت اول رمز رو در نظر می‌گیره
    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "رمز عبور خیلی طولانیه. کوتاه‌ترش کن."
      });
    }

    const ipKey = `register_ip_${getClientKey(req)}`;

    if (await isBlocked(ipKey, MAX_REGISTRATIONS_PER_IP, REGISTER_WINDOW_MS)) {
      res.setHeader("Retry-After", String(REGISTER_WINDOW_MS / 1000));

      return res.status(429).json({
        success: false,
        message: "تعداد درخواست‌ها زیاد بود. کمی بعد دوباره تلاش کن."
      });
    }

    await recordAttempt(ipKey, REGISTER_WINDOW_MS);

    const credentialRef = adminDb
      .collection("phoneCredentials")
      .doc(normalizedPhone);

    const userIdRef = adminDb.collection("userIds").doc(normalizedUserId);

    // شناسه‌ی کاربر رو خودمون می‌سازیم (دیگه نیازی به ساخت کاربر Firebase Auth نیست)
    const userRef = adminDb.collection("users").doc();
    const uid = userRef.id;

    const passwordHash = await bcrypt.hash(password, 12);

    // بررسی یکتایی شماره و شناسه و ساخت سندها در یک تراکنش
    await adminDb.runTransaction(async (transaction) => {
      const credential = await transaction.get(credentialRef);
      const existingUserId = await transaction.get(userIdRef);

      if (credential.exists) {
        throw new Error("PHONE_ALREADY_REGISTERED");
      }

      if (existingUserId.exists) {
        throw new Error("USER_ID_ALREADY_EXISTS");
      }

      transaction.set(credentialRef, {
        uid,
        passwordHash,
        phone: normalizedPhone,
        createdAt: FieldValue.serverTimestamp()
      });

      transaction.set(userIdRef, {
        uid,
        createdAt: FieldValue.serverTimestamp()
      });

      transaction.set(userRef, {
        firstName: firstName.trim(),
        userId: normalizedUserId,
        gender,
        age: parsedAge,
        createdAt: FieldValue.serverTimestamp()
      });
    });

    setSessionCookie(res, uid);

    // موقت: تا وقتی همه‌ی صفحه‌ها از فایربیس سمت مرورگر جدا نشدن
    const token = await adminAuth.createCustomToken(uid);

    return res.status(201).json({
      success: true,
      message: "ثبت‌نام با موفقیت انجام شد.",
      token
    });
  } catch (error) {
    if (error.message === "PHONE_ALREADY_REGISTERED") {
      return res.status(409).json({
        success: false,
        message: "این شماره قبلاً ثبت شده است."
      });
    }

    if (error.message === "USER_ID_ALREADY_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "این شناسه قبلاً انتخاب شده است."
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "ثبت‌نام انجام نشد. دوباره تلاش کنید."
    });
  }
}
