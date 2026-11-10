
import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";

function getProfileDetails(data) {
  const preferences = data.preferenceDetails || {};

  const type = Array.isArray(preferences.type)
    ? preferences.type
    : [];

  const redFlags = Array.isArray(preferences.redFlags)
    ? preferences.redFlags
    : [];

  return [
    ...type.map(item => ({
      questionId: item.questionId,
      optionId: item.optionId,
      category: "type",
      code: item.code || null,
      label: item.label
    })),

    ...redFlags.map(item => ({
      questionId: item.questionId,
      optionId: item.optionId,
      category: "redFlag",
      code: item.code || null,
      label: item.label
    }))
  ].filter(item =>
    typeof item.label === "string" &&
    item.label.length > 0
  );
}

function getProfile(data) {
  const profile = data.myProfile || {};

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

function formatUser(doc) {
  const data = doc.data();

  return {
    id: doc.id,
    firstName: data.firstName || "",
    userId: data.userId || "",
    gender: data.gender || "",
    age: data.age || null,
    myProfile: getProfile(data),
    profileDetails: getProfileDetails(data)
  };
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

    const idToken = authorization.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    const snapshot = await adminDb
      .collection("users")
      .get();

    const currentDoc = snapshot.docs.find(
      doc => doc.id === decodedToken.uid
    );

    if (!currentDoc) {
      return res.status(404).json({
        success: false,
        message: "پروفایل شما پیدا نشد."
      });
    }

    const currentUser = formatUser(currentDoc);

    const users = snapshot.docs
      .filter(doc => doc.id !== decodedToken.uid)
      .map(formatUser)
      .filter(user => user.profileDetails.length > 0);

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

