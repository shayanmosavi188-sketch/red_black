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

    const decoded = await adminAuth.verifyIdToken(
      authorization.slice(7)
    );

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

    const snapshot = await adminDb
      .collection("challenges")
      .doc(challengeId)
      .get();

    if (!snapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "چالش پیدا نشد."
      });
    }

    const challenge = snapshot.data();

    const isPlayer1 = challenge.player1 === currentUid;
    const isPlayer2 = challenge.player2 === currentUid;

    if (!isPlayer1 && !isPlayer2) {
      return res.status(403).json({
        success: false,
        message: "اجازه دسترسی به نتیجه این چالش رو نداری."
      });
    }

    const player1Progress =
      challenge.player1Progress || {};

    const player2Progress =
      challenge.player2Progress || {};

    const player1Finished =
      player1Progress.completed === true ||
      player1Progress.stopped === true;

    const player2Finished =
      player2Progress.completed === true ||
      player2Progress.stopped === true;

    if (!player1Finished || !player2Finished) {
      return res.status(409).json({
        success: false,
        resultAvailable: false,
        message: "نتیجه هنوز آماده نیست."
      });
    }

    const player1Snapshot = await adminDb
      .collection("users")
      .doc(challenge.player1)
      .get();

    const player2Snapshot = await adminDb
      .collection("users")
      .doc(challenge.player2)
      .get();

    const player1User = player1Snapshot.exists
      ? player1Snapshot.data()
      : {};

    const player2User = player2Snapshot.exists
      ? player2Snapshot.data()
      : {};

    function formatProgress(progress, user) {
      return {
        name:
          `${user.firstName || ""} ${user.lastName || ""}`.trim(),

        completed: progress.completed === true,
        stopped: progress.stopped === true,

        stoppedAtStage: progress.stopped
          ? progress.stage || null
          : null,

        decision: progress.decision || null,

        answers: progress.answers || {}
      };
    }

    return res.status(200).json({
      success: true,
      resultAvailable: true,

      challengeId,

      players: {
        player1: formatProgress(
          player1Progress,
          player1User
        ),

        player2: formatProgress(
          player2Progress,
          player2User
        )
      },

      myPlayer: isPlayer1 ? "player1" : "player2"
    });

  } catch (error) {
    console.error("Challenge result error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت نتیجه چالش با مشکل مواجه شد."
    });
  }
}
