import { adminDb } from "../lib/firebaseAdmin.js";
import { getSessionUid, clearSessionCookie } from "../lib/session.js";

// GET    /api/me  → اطلاعات عمومی کاربر وارد‌شده
// DELETE /api/me  → خروج از حساب

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "DELETE") {
    clearSessionCookie(res);

    return res.status(200).json({ success: true });
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  try {
    const uid = getSessionUid(req);

    if (!uid) {
      return res.status(401).json({
        success: false,
        message: "احراز هویت انجام نشد."
      });
    }

    const snapshot = await adminDb.collection("users").doc(uid).get();

    if (!snapshot.exists) {
      clearSessionCookie(res);

      return res.status(401).json({
        success: false,
        message: "حساب کاربری پیدا نشد."
      });
    }

    const data = snapshot.data();

    // فقط فیلدهای عمومی؛ هیچ‌وقت کل سند (شامل رمز هش‌شده یا شماره) برنگردون
    return res.status(200).json({
      success: true,
      user: {
        uid,
        firstName: data.firstName ?? null,
        userId: data.userId ?? null,
        gender: data.gender ?? null,
        age: data.age ?? null,
        preferencesCompleted: data.preferencesCompleted === true,
        profileCompleted: data.profileCompleted === true
      }
    });
  } catch (error) {
    console.error("Me error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت اطلاعات کاربر با مشکل مواجه شد."
    });
  }
}
