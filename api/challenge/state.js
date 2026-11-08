    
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

    const challengeRef = adminDb
      .collection("challenges")
      .doc(challengeId);

    const snapshot = await challengeRef.get();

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
        message: "اجازه دسترسی نداری."
      });
    }

    if (
      !["accepted", "completed"].includes(challenge.status)
    ) {
      return res.status(409).json({
        success: false,
        message: "چالش هنوز شروع نشده."
      });
    }

    const myProgress = isPlayer1
      ? challenge.player1Progress || {}
      : challenge.player2Progress || {};

    const opponentProgress = isPlayer1
      ? challenge.player2Progress || {}
      : challenge.player1Progress || {};

    const nextQuestion = Number.isInteger(
      myProgress.nextQuestion
    )
      ? myProgress.nextQuestion
      : 0;

    const completed = myProgress.completed === true;
    const stopped = myProgress.stopped === true;

    const otherFinished =
      opponentProgress.completed === true ||
      opponentProgress.stopped === true;

    const bothFinished =
      (completed || stopped) && otherFinished;

    return res.status(200).json({
      success: true,

      status: challenge.status,

      myProgress: {
        nextQuestion,
        currentStage: completed || stopped
          ? myProgress.stage || 4
          : Math.floor(nextQuestion / 5) + 1,

        currentQuestion: completed || stopped
          ? 4
          : nextQuestion % 5,

        completed,
        stopped,
        decision: myProgress.decision || null,

        answers: myProgress.answers || {}
      },

      opponentProgress: {
        completed: opponentProgress.completed === true,
        stopped: opponentProgress.stopped === true,
        finished: otherFinished
      },

      bothFinished,
      resultAvailable: bothFinished
    });

  } catch (error) {
    console.error("Challenge state error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت وضعیت چالش با مشکل مواجه شد."
    });
  }
}


