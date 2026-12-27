import { adminDb } from "../lib/firebaseAdmin.js";
import { requireUid } from "../lib/session.js";
import { getFeatureCode } from "../feature-codes.js";
import { handleInvite, handleInviteVisit, handleInviteResult } from "../lib/invite.js";
import { handleInviteCard, handleInviteCardPage } from "../lib/inviteCard.js";
import { handleDashboard } from "../lib/dashboard.js";

export default async function handler(req, res) {
  const action = Array.isArray(req.query?.action)
    ? req.query.action[0]
    : req.query?.action;

  // بازی دعوتی: /api/profile?action=invite (بدون تابع جدید، چون سقف توابع Vercel محدوده)
  if (action === "invite") {
    return handleInvite(req, res);
  }

  // ثبت ورود دوست با لینک دعوت (بدون نیاز به ورود)
  if (action === "card_page") {
    return handleInviteCardPage(req, res);
  }

  if (action === "card") {
    return handleInviteCard(req, res);
  }

  if (action === "invite_visit") {
    return handleInviteVisit(req, res);
  }

  // نتیجه‌ی بازی دعوتی (مقایسه با کسی که لینک رو فرستاده)
  if (action === "invite_result") {
    return handleInviteResult(req, res);
  }

  // صفحه‌ی اصلی: تاریخچه‌ی چت، آزمون‌ها و چالش‌ها
  if (action === "dashboard") {
    return handleDashboard(req, res);
  }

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
    const userSnapshot = await userRef.get();

    if (!userSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "اطلاعات حساب کاربری پیدا نشد."
      });
    }

    const gender = userSnapshot.data().gender;

    if (!["male", "female"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "جنسیت حساب کاربری معتبر نیست."
      });
    }

    const { myProfile, profileDetails } = req.body || {};

    const categories = ["personality", "style", "interests"];

    if (
      !myProfile ||
      typeof myProfile !== "object" ||
      Array.isArray(myProfile) ||
      !Array.isArray(profileDetails) ||
      profileDetails.length > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات پروفایل معتبر نیست."
      });
    }

    for (const category of categories) {
      if (
        !Array.isArray(myProfile[category]) ||
        myProfile[category].length > 24 ||
        !myProfile[category].every(
          (item) =>
            typeof item === "string" &&
            item.trim().length > 0 &&
            item.length <= 100
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "پاسخ‌های پروفایل معتبر نیستند."
        });
      }
    }

    const validDetails = profileDetails.every((item) => {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.questionId !== "string" ||
        item.questionId.length > 50 ||
        !categories.includes(item.category) ||
        typeof item.optionId !== "string" ||
        item.optionId.length > 50 ||
        typeof item.label !== "string" ||
        item.label.trim().length === 0 ||
        item.label.length > 100 ||
        !Number.isInteger(item.featureId)
      ) {
        return false;
      }

      const expectedCode = getFeatureCode(item.category, item.optionId);

      return expectedCode !== null && expectedCode === item.featureId;
    });

    if (!validDetails) {
      return res.status(400).json({
        success: false,
        message: "جزئیات یا کدهای ویژگی پروفایل معتبر نیستند."
      });
    }

    // فقط اطلاعات معتبر و موردنیاز ذخیره می‌شوند
    const savedProfile = {
      gender,
      personality: myProfile.personality,
      style: myProfile.style,
      interests: myProfile.interests
    };

    const savedDetails = profileDetails.map((item) => ({
      questionId: item.questionId,
      category: item.category,
      optionId: item.optionId,
      featureId: item.featureId,
      label: item.label
    }));

    await userRef.set(
      {
        myProfile: savedProfile,
        profileDetails: savedDetails,
        profileCompleted: true,
        profileUpdatedAt: new Date()
      },
      { merge: true }
    );

    return res.status(200).json({
      success: true,
      message: "پروفایلت با موفقیت ذخیره شد."
    });
  } catch (error) {
    console.error("Profile API error:", error);

    return res.status(500).json({
      success: false,
      message: "ذخیره پروفایل انجام نشد."
    });
  }
}
