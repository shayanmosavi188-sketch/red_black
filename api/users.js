import { adminDb } from "../lib/firebaseAdmin.js";
import { requireUid } from "../lib/session.js";

// حداکثر تعداد کاربرهایی که توی یه درخواست برگردونده می‌شن
// (بدون این حد، با زیاد شدن کاربرها هر درخواست کل دیتابیس رو می‌خونه)
const MAX_USERS = 500;

function getProfileDetails(data) {
  const preferences = data.preferenceDetails || {};

  const type = Array.isArray(preferences.type) ? preferences.type : [];

  const redFlags = Array.isArray(preferences.redFlags)
    ? preferences.redFlags
    : [];

  return [
    ...type.map((item) => ({
      questionId: item.questionId,
      optionId: item.optionId,
      category: "type",
      code: item.code || null,
      label: item.label
    })),

    ...redFlags.map((item) => ({
      questionId: item.questionId,
      optionId: item.optionId,
      category: "redFlag",
      code: item.code || null,
      label: item.label
    }))
  ].filter((item) => typeof item.label === "string" && item.label.length > 0);
}

function getProfile(data) {
  const profile = data.myProfile || {};

  return {
    personality: Array.isArray(profile.personality) ? profile.personality : [],
    style: Array.isArray(profile.style) ? profile.style : [],
    interests: Array.isArray(profile.interests) ? profile.interests : []
  };
}

// ویژگی‌های پروفایل شخصی هر کاربر (فقط شناسه‌ی گزینه و برچسب)
function getProfileTraits(data) {
  const details = Array.isArray(data.profileDetails) ? data.profileDetails : [];

  return details
    .filter(
      (item) =>
        item &&
        typeof item.optionId === "string" &&
        typeof item.category === "string"
    )
    .slice(0, 72)
    .map((item) => ({
      category: item.category,
      optionId: item.optionId,
      label: typeof item.label === "string" ? item.label : ""
    }));
}

function formatUser(doc) {
  const data = doc.data();

  return {
    id: doc.id,
    firstName: data.firstName || "",
    userId: data.userId || "",
    gender: data.gender || "",
    age: data.age || null,
    myProfile: getProfile(data),
    profileTraits: getProfileTraits(data),
    profileDetails: getProfileDetails(data)
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    // احراز هویت با کوکی نشست (اگه وارد نشده باشه، خودش ۴۰۱ می‌ده)
    const uid = requireUid(req, res);

    if (!uid) return;

    // سند خود کاربر رو مستقیم می‌خونیم (نه با گشتن بین همه‌ی سندها)
    const currentDoc = await adminDb.collection("users").doc(uid).get();

    if (!currentDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "پروفایل شما پیدا نشد."
      });
    }

    const currentUser = formatUser(currentDoc);

    const snapshot = await adminDb
      .collection("users")
      .limit(MAX_USERS + 1)
      .get();

    const users = snapshot.docs
      .filter((doc) => doc.id !== uid)
      .slice(0, MAX_USERS)
      .map(formatUser)
      .filter((user) => user.profileDetails.length > 0);

    return res.status(200).json({
      success: true,
      myProfile: currentUser.myProfile,
      myProfileDetails: currentUser.profileDetails,
      users
    });
  } catch (error) {
    console.error("Users API error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت فهرست کاربران انجام نشد."
    });
  }
}
