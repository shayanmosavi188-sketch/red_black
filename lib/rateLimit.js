import crypto from "node:crypto";
import { adminDb } from "./firebaseAdmin.js";

// ==============================
// محدودیت تعداد تلاش (ضد حدس‌زدن رمز و ساخت حساب انبوه)
// شمارنده‌ها توی کالکشن rateLimits ذخیره می‌شن (فقط سرور بهش دسترسی داره)
// ==============================

const COLLECTION = "rateLimits";

function docRef(key) {
  const id = crypto.createHash("sha256").update(key).digest("hex");

  return adminDb.collection(COLLECTION).doc(id);
}

// آی‌پی کاربر (هش‌شده؛ آی‌پی خام ذخیره نمی‌شه)
export function getClientKey(req) {
  const forwarded =
    req.headers["x-vercel-forwarded-for"] ||
    req.headers["x-forwarded-for"] ||
    "";

  const ip =
    String(forwarded).split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";

  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

export async function isBlocked(key, limit, windowMs) {
  const snapshot = await docRef(key).get();

  if (!snapshot.exists) return false;

  const { count, windowStart } = snapshot.data();

  if (Date.now() - windowStart > windowMs) return false;

  return count >= limit;
}

// ثبت یک تلاش (ناموفق یا هر تلاشی که می‌خوایم بشماریم)
export async function recordAttempt(key, windowMs) {
  const ref = docRef(key);

  await adminDb.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const now = Date.now();
    const data = snapshot.exists ? snapshot.data() : null;

    if (!data || now - data.windowStart > windowMs) {
      transaction.set(ref, { count: 1, windowStart: now });
    } else {
      transaction.update(ref, { count: data.count + 1 });
    }
  });
}

export async function clearAttempts(key) {
  try {
    await docRef(key).delete();
  } catch (error) {
    console.warn("Rate limit cleanup failed.");
  }
}
