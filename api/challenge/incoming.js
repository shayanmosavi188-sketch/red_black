import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    // احراز هویت
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const idToken = authorization.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    const currentUid = decodedToken.uid;

    // دریافت دعوت‌های منتظر پاسخ
    const snapshot = await adminDb
      .collection("challenges")
      .where("player2", "==", currentUid)
      .where("status", "==", "pending")
      .get();

    // اطلاعات بازیکنان دعوت‌کننده
    const invitations = await Promise.all(
      snapshot.docs.map(async challengeDoc => {
        const challenge = challengeDoc.data();

        const senderDoc = await adminDb
          .collection("users")
          .doc(challenge.player1)
          .get();

        const sender = senderDoc.exists
          ? senderDoc.data()
          : {};

        return {
          challengeId: challengeDoc.id,
          senderUid: challenge.player1,
          firstName: sender.firstName || "بازیکن",
          lastName: sender.lastName || "",
          createdAt: challenge.createdAt
            ? challenge.createdAt.toDate().toISOString()
            : null
        };
      })
    );

    return res.status(200).json({
      success: true,
      invitations
    });

  } catch (error) {
    console.error("Incoming challenges error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت دعوت‌ها انجام نشد."
    });
  }
}
