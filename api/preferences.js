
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

    const { myType, myRedFlags } = req.body || {};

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

    if (
      !isValidAnswers(myType) ||
      !isValidAnswers(myRedFlags)
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات کوییز معتبر نیست."
      });
    }

    await adminDb.collection("users").doc(decodedToken.uid).set(
      {
        myType,
        myRedFlags,
        preferencesUpdatedAt: new Date()
      },
      { merge: true }
    );

    return res.status(200).json({
      success: true,
      message: "سلیقه‌ات با موفقیت ذخیره شد."
    });

  } catch (error) {
    console.error("Preferences API error:", error.message);

    return res.status(500).json({
      success: false,
      message: "ذخیره اطلاعات انجام نشد."
    });
  }
}
