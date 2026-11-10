import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";
import { getSimilarityCode } from "../lib/similarityCodes.js";

function isValidDetails(value) {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.every((item) =>
      item &&
      typeof item.questionId === "string" &&
      typeof item.optionId === "string" &&
      typeof item.label === "string" &&
      item.questionId.length <= 50 &&
      item.optionId.length <= 50 &&
      item.label.length <= 200
    )
  );
}

function addFeatureCodes(items, category) {
  const result = [];

  for (const item of items) {
    const code = getSimilarityCode(
      category,
      item.questionId,
      item.optionId
    );

    // انتخاب عمومی مدل مو، معیار شباهت محسوب نمی‌شود.
    const isNeutralHair =
      category === "type" &&
      item.questionId === "hair" &&
      item.optionId === "any";

    if (!code && !isNeutralHair) {
      return null;
    }

    result.push({
      questionId: item.questionId,
      optionId: item.optionId,
      label: item.label,
      code: code || null
    });
  }

  return result;
}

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
        message: "احراز هویت انجام نشد."
      });
    }

    const token = authorization.slice(7);
    const decoded = await adminAuth.verifyIdToken(token);

    const userRef = adminDb.collection("users").doc(decoded.uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "کاربر پیدا نشد."
      });
    }

    const userData = userSnap.data();
    const {
      myType,
      myRedFlags,
      preferenceDetails
    } = req.body || {};

    if (
      !Array.isArray(myType) ||
      !Array.isArray(myRedFlags) ||
      !preferenceDetails ||
      typeof preferenceDetails !== "object"
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات ارسالی معتبر نیست."
      });
    }

    if (
      myType.length > 100 ||
      myRedFlags.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "تعداد انتخاب‌ها بیش از حد مجاز است."
      });
    }

    const gender = userData.gender;

    if (!["male", "female"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "جنسیت حساب کاربری معتبر نیست."
      });
    }

    if (preferenceDetails.gender !== gender) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات جنسیت با حساب کاربری مطابقت ندارد."
      });
    }

    const typeDetails = preferenceDetails.type;
    const redFlagDetails = preferenceDetails.redFlags;

    if (
      !isValidDetails(typeDetails) ||
      !isValidDetails(redFlagDetails)
    ) {
      return res.status(400).json({
        success: false,
        message: "جزئیات انتخاب‌ها معتبر نیست."
      });
    }

    const codedTypeDetails = addFeatureCodes(
      typeDetails,
      "type"
    );

    const codedRedFlagDetails = addFeatureCodes(
      redFlagDetails,
      "redFlag"
    );

    if (!codedTypeDetails || !codedRedFlagDetails) {
      return res.status(400).json({
        success: false,
        message: "یکی از گزینه‌ها در جدول ویژگی‌ها تعریف نشده است."
      });
    }

    await userRef.update({
      myType,
      myRedFlags,

      preferenceDetails: {
        gender,
        type: codedTypeDetails,
        redFlags: codedRedFlagDetails
      },

      preferencesCompleted: true,
      preferencesUpdatedAt: new Date()
    });

    return res.status(200).json({
      success: true,
      message: "سلیقه‌ها با موفقیت ذخیره شدند."
    });

  } catch (error) {
    console.error("Preferences API Error:", error);

    return res.status(500).json({
      success: false,
      message: "خطا در ذخیره اطلاعات."
    });
  }
}
