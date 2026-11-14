
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";

import { getSimilarityCode } from "../../lib/similarityCodes.js";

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

    const decoded = await adminAuth.verifyIdToken(
      authorization.slice(7)
    );

    const actorId = decoded.uid;

    const { targetId, decision } = req.body || {};

    // اعتبارسنجی ورودی
    if (
      typeof targetId !== "string" ||
      !targetId ||
      targetId === actorId
    ) {
      return res.status(400).json({
        success: false,
        message: "شناسه کاربر مقصد معتبر نیست."
      });
    }

    if (!["accept", "reject"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "نوع تصمیم معتبر نیست."
      });
    }

    // دریافت پروفایل‌ها از دیتابیس
    const actorRef = adminDb.collection("users").doc(actorId);
    const targetRef = adminDb.collection("users").doc(targetId);

    const [actorSnap, targetSnap] = await Promise.all([
      actorRef.get(),
      targetRef.get()
    ]);

    if (!actorSnap.exists || !targetSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "پروفایل یکی از کاربران پیدا نشد."
      });
    }

    const actorData = actorSnap.data();
    const targetData = targetSnap.data();

    // استخراج ویژگی‌های type
    function extractCodes(data) {
      const preferences = data.preferenceDetails || {};
      const items = Array.isArray(preferences.type)
        ? preferences.type
        : [];

      const codes = new Set();

      for (const item of items) {
        const code = getSimilarityCode(
          "type",
          item.questionId,
          item.optionId
        );

        if (code) {
          codes.add(code);
        }
      }

      return [...codes];
    }

    const actorCodes = new Set(extractCodes(actorData));
    const targetCodes = new Set(extractCodes(targetData));

    const sharedFeatures = [...actorCodes].filter(
      code => targetCodes.has(code)
    );

    // ثبت رویداد
    const eventRef = adminDb
      .collection("matchingEvents")
      .doc();

    await eventRef.set({
      actorId,
      targetId,
      decision,
      sharedFeatures,
      createdAt: new Date()
    });

    return res.status(200).json({
      success: true,
      message: "تصمیم با موفقیت ثبت شد.",
      eventId: eventRef.id,
      sharedCount: sharedFeatures.length
    });

  } catch (error) {
    console.error("Matching event error:", error);

    return res.status(500).json({
      success: false,
      message: "ثبت تصمیم انجام نشد."
    });
  }
}
