
import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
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
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const idToken = authorization.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    const userRef = adminDb.collection("users").doc(decodedToken.uid);
    const userSnapshot = await userRef.get();

    if (!userSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "اطلاعات حساب کاربری پیدا نشد."
      });
    }

    const userData = userSnapshot.data();
    const gender = userData.gender;

    if (!["male", "female"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "جنسیت حساب کاربری معتبر نیست."
      });
    }

    const {
      myType,
      myRedFlags,
      preferenceDetails
    } = req.body || {};

    function isValidAnswers(value) {
      return (
        Array.isArray(value) &&
        value.length <= 48 &&
        value.every(
          item =>
            typeof item === "string" &&
            item.trim().length > 0 &&
            item.length <= 100
        )
      );
    }

    function isValidDetails(value, expectedCategory) {
      return (
        Array.isArray(value) &&
        value.length <= 48 &&
        value.every(item =>
          item &&
          typeof item === "object" &&
          typeof item.questionId === "string" &&
          item.questionId.length <= 50 &&
          typeof item.optionId === "string" &&
          item.optionId.length <= 50 &&
          typeof item.label === "string" &&
          item.label.trim().length > 0 &&
          item.label.length <= 100
        )
      );
    }

    if (
      !isValidAnswers(myType) ||
      !isValidAnswers(myRedFlags)
    ) {
      return res.status(400).json({
        success: false,
        message: "پاسخ‌های آزمون معتبر نیستند."
      });
    }

    if (
      !preferenceDetails ||
      typeof preferenceDetails !== "object" ||
      Array.isArray(preferenceDetails) ||
      !isValidDetails(preferenceDetails.type, "type") ||
      !isValidDetails(preferenceDetails.redFlags, "redFlag")
    ) {
      return res.status(400).json({
        success: false,
        message: "جزئیات آزمون معتبر نیست."
      });
    }

    const savedData = {
      myType,
      myRedFlags,

      preferenceDetails: {
        gender,
        type: preferenceDetails.type,
        redFlags: preferenceDetails.redFlags
      },

      preferencesCompleted: true,
      preferencesUpdatedAt: new Date()
    };

    await userRef.set(savedData, { merge: true });

    return res.status(200).json({
      success: true,
      message: "سلیقه‌ات با موفقیت ذخیره شد."
    });

  } catch (error) {
    console.error("Preferences API error:", error);

    return res.status(500).json({
      success: false,
      message: "ذخیره اطلاعات انجام نشد."
    });
  }
}
