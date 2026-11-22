
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    // احراز هویت
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const idToken = authorization.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const currentUid = decodedToken.uid;

    const { challengeId, action } = req.body || {};

    // بررسی ورودی‌ها
    if (
      typeof challengeId !== "string" ||
      !challengeId.trim() ||
      !["accept", "reject"].includes(action)
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات درخواست معتبر نیست."
      });
    }

    const challengeRef = adminDb
      .collection("challenges")
      .doc(challengeId);

    // بررسی و تغییر وضعیت به‌صورت اتمیک
    const result = await adminDb.runTransaction(async transaction => {
      const challengeDoc = await transaction.get(challengeRef);

      if (!challengeDoc.exists) {
        throw new Error("CHALLENGE_NOT_FOUND");
      }

      const challenge = challengeDoc.data();

      // فقط بازیکن دوم اجازه پاسخ دارد
      if (challenge.player2 !== currentUid) {
        throw new Error("NOT_AUTHORIZED");
      }

      if (challenge.status !== "pending") {
        throw new Error("ALREADY_RESPONDED");
      }

      const newStatus =
        action === "accept" ? "accepted" : "rejected";

      transaction.update(challengeRef, {
        status: newStatus,
        respondedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      });

      return newStatus;
    });

    return res.status(200).json({
      success: true,
      status: result,
      message: result === "accepted"
        ? "دعوت چالش قبول شد! 🎮"
        : "دعوت چالش رد شد."
    });

  } catch (error) {
    console.error("Respond challenge error:", error);

    const errors = {
      CHALLENGE_NOT_FOUND: [404, "چالش پیدا نشد."],
      NOT_AUTHORIZED: [403, "اجازه پاسخ به این دعوت را نداری."],
      ALREADY_RESPONDED: [409, "این دعوت قبلاً پاسخ داده شده."]
    };

    const knownError = errors[error.message];

    return res.status(knownError?.[0] || 500).json({
      success: false,
      message: knownError?.[1] || "پاسخ به دعوت انجام نشد."
    });
  }
}
