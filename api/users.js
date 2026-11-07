
                  
import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";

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

    const snapshot = await adminDb.collection("users").get();

    const users = snapshot.docs
      .filter(doc => doc.id !== decodedToken.uid)
      .map(doc => {
        const data = doc.data();
        const profile = data.myProfile || {};

        return {
          id: doc.id,

          firstName: data.firstName || "",
          lastName: data.lastName || "",
          age: data.age || null,

          myType: Array.isArray(data.myType)
            ? data.myType
            : [],

          myRedFlags: Array.isArray(data.myRedFlags)
            ? data.myRedFlags
            : [],

          myProfile: {
            personality: Array.isArray(profile.personality)
              ? profile.personality
              : [],

            style: Array.isArray(profile.style)
              ? profile.style
              : [],

            interests: Array.isArray(profile.interests)
              ? profile.interests
              : []
          },

          profileDetails: Array.isArray(data.profileDetails)
            ? data.profileDetails
                .filter(item =>
                  item &&
                  typeof item.label === "string" &&
                  typeof item.category === "string" &&
                  Number.isInteger(item.featureId)
                )
                .map(item => ({
                  questionId: item.questionId,
                  optionId: item.optionId,
                  category: item.category,
                  featureId: item.featureId,
                  label: item.label
                }))
            : []
        };
      });

    return res.status(200).json({
      success: true,
      users
    });

  } catch (error) {
    console.error("Users API error:", error);

    return res.status(401).json({
      success: false,
      message: "دریافت فهرست کاربران انجام نشد."
    });
  }
}
