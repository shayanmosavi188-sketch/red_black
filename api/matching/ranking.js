
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";

const ALL_FEATURE_CODES = Array.from(
  { length: 54 },
  (_, index) => `T${String(index + 1).padStart(2, "0")}`
);

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "احراز هویت انجام نشد."
      });
    }

    const token = authorization.slice(7);
    await adminAuth.verifyIdToken(token);

    const rankingRef = adminDb
      .collection("matchingConfig")
      .doc("ranking");

    const rankingSnap = await rankingRef.get();

    const weights = {};

    // مقدار اولیه تمام ویژگی‌ها صفر است
    for (const code of ALL_FEATURE_CODES) {
      weights[code] = 0;
    }

    let totalEvents = 0;
    let updatedAt = null;

    if (rankingSnap.exists) {
      const data = rankingSnap.data();

      if (data.weights && typeof data.weights === "object") {
        for (const code of ALL_FEATURE_CODES) {
          const value = Number(data.weights[code]);

          if (Number.isFinite(value)) {
            weights[code] = value;
          }
        }
      }

      totalEvents = Number(data.totalEvents) || 0;

      updatedAt = data.updatedAt?.toDate
        ? data.updatedAt.toDate().toISOString()
        : null;
    }

    return res.status(200).json({
      success: true,
      weights,
      totalEvents,
      updatedAt
    });

  } catch (error) {
    console.error("Ranking API Error:", error);

    return res.status(500).json({
      success: false,
      message: "خطا در دریافت جدول رتبه‌بندی."
    });
  }
}
