import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";

function getProfile(data) {
  const profile = data?.myProfile || {};

  return {
    personality: Array.isArray(profile.personality)
      ? profile.personality
      : [],
    style: Array.isArray(profile.style)
      ? profile.style
      : [],
    interests: Array.isArray(profile.interests)
      ? profile.interests
      : []
  };
}

function getDetails(data) {
  return Array.isArray(data?.profileDetails)
    ? data.profileDetails
        .filter(item =>
          item &&
          typeof item.label === "string" &&
          ["personality", "style", "interests"].includes(item.category)
        )
        .map(item => ({
          questionId: item.questionId,
          optionId: item.optionId,
          category: item.category,
          label: item.label
        }))
    : [];
}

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
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const token = authorization.slice(7);
    const decoded = await adminAuth.verifyIdToken(token);

    const snapshot = await adminDb.collection("users").get();

    const ownDoc = snapshot.docs.find(
      doc => doc.id === decoded.uid
    );

    if (!ownDoc) {
      return res.status(404).json({
        success: false,
        message: "پروفایل شما پیدا نشد."
      });
    }

    const ownData = ownDoc.data();

    const users = snapshot.docs
      .filter(doc => doc.id !== decoded.uid)
      .map(doc => {
        const data = doc.data();

        return {
          id: doc.id,
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          age: data.age || null,
          myProfile: getProfile(data),
          profileDetails: getDetails(data)
        };
      });

    return res.status(200).json({
      success: true,

      myProfile: getProfile(ownData),
      myProfileDetails: getDetails(ownData),

      users
    });

  } catch (error) {
    console.error("Users API error:", error.message);

    return res.status(500).json({
      success: false,
      message: "دریافت اطلاعات کاربران انجام نشد."
    });
  }
}
