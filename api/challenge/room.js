
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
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
    const currentUid = decoded.uid;

    const challengeId = req.query.challengeId;

    if (
      typeof challengeId !== "string" ||
      !challengeId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "شناسه چالش معتبر نیست."
      });
    }

    const challengeRef = adminDb
      .collection("challenges")
      .doc(challengeId);

    const challengeSnapshot = await challengeRef.get();

    if (!challengeSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "چالش پیدا نشد."
      });
    }

    const challenge = challengeSnapshot.data();

    if (
      challenge.player1 !== currentUid &&
      challenge.player2 !== currentUid
    ) {
      return res.status(403).json({
        success: false,
        message: "اجازه دسترسی به این اتاق رو نداری."
      });
    }

    if (challenge.status !== "accepted") {
      return res.status(409).json({
        success: false,
        status: challenge.status,
        message: "هنوز هر دو بازیکن برای شروع چالش آماده نیستند."
      });
    }

    const opponentUid =
      challenge.player1 === currentUid
        ? challenge.player2
        : challenge.player1;

    const opponentSnapshot = await adminDb
      .collection("users")
      .doc(opponentUid)
      .get();

    const opponent = opponentSnapshot.exists
      ? opponentSnapshot.data()
      : {};

    return res.status(200).json({
      success: true,
      challenge: {
        challengeId,
        status: challenge.status,
        currentStage: challenge.currentStage,
        currentQuestion: challenge.currentQuestion
      },
      opponent: {
        firstName: opponent.firstName || "",
        lastName: opponent.lastName || ""
      }
    });

  } catch (error) {
    console.error("Challenge room error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت اطلاعات اتاق با مشکل مواجه شد."
    });
  }
}
