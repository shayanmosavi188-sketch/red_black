import { adminDb } from "../lib/firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";
import { requireUid } from "../lib/session.js";
import { getSimilarityCode } from "../lib/similarityCodes.js";

function isValidDetails(value) {
  return (
    Array.isArray(value) &&
    value.length <= 100 &&
    value.every(
      (item) =>
        item &&
        typeof item.questionId === "string" &&
        typeof item.optionId === "string" &&
        typeof item.label === "string" &&
        item.questionId.length <= 50 &&
        item.optionId.length <= 50 &&
        item.label.trim().length > 0 &&
        item.label.length <= 200 &&
        // برچسب‌ها بعداً به کاربرهای دیگه نشون داده می‌شن؛ تگ HTML قبول نمی‌کنیم
        !/[<>]/.test(item.label)
    )
  );
}

// یه گزینه نباید دوبار ارسال شده باشه
function hasDuplicates(items) {
  const seen = new Set();

  for (const item of items) {
    const key = `${item.questionId}:${item.optionId}`;

    if (seen.has(key)) return true;

    seen.add(key);
  }

  return false;
}

function addFeatureCodes(items, category) {
  const result = [];

  for (const item of items) {
    const code = getSimilarityCode(category, item.questionId, item.optionId);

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
      label: item.label.trim(),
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
    // احراز هویت با کوکی نشست (اگه وارد نشده باشه، خودش ۴۰۱ می‌ده)
    const uid = requireUid(req, res);

    if (!uid) return;

    const userRef = adminDb.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "کاربر پیدا نشد."
      });
    }

    const userData = userSnap.data();
    const { preferenceDetails } = req.body || {};

    if (!preferenceDetails || typeof preferenceDetails !== "object") {
      return res.status(400).json({
        success: false,
        message: "اطلاعات ارسالی معتبر نیست."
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

    if (!isValidDetails(typeDetails) || !isValidDetails(redFlagDetails)) {
      return res.status(400).json({
        success: false,
        message: "جزئیات انتخاب‌ها معتبر نیست."
      });
    }

    if (hasDuplicates(typeDetails) || hasDuplicates(redFlagDetails)) {
      return res.status(400).json({
        success: false,
        message: "انتخاب‌های تکراری ارسال شده."
      });
    }

    const codedTypeDetails = addFeatureCodes(typeDetails, "type");
    const codedRedFlagDetails = addFeatureCodes(redFlagDetails, "redFlag");

    if (!codedTypeDetails || !codedRedFlagDetails) {
      return res.status(400).json({
        success: false,
        message: "یکی از گزینه‌ها در جدول ویژگی‌ها تعریف نشده است."
      });
    }

    await userRef.update({
      // لیست برچسب‌ها از روی جزئیات تأییدشده ساخته می‌شه، نه از ورودی جداگانه‌ی کاربر
      myType: codedTypeDetails.map((item) => item.label),
      myRedFlags: codedRedFlagDetails.map((item) => item.label),

      preferenceDetails: {
        gender,
        type: codedTypeDetails,
        redFlags: codedRedFlagDetails
      },

      preferencesCompleted: true,
      preferencesUpdatedAt: FieldValue.serverTimestamp()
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
