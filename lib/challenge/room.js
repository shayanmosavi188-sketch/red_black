
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";

const TOTAL_QUESTIONS = 20;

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

    const challengeSnapshot = await challengeRef.get();

    if (!challengeSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "چالش پیدا نشد."
      });
    }

    const challenge = challengeSnapshot.data();

    const isPlayer1 = challenge.player1 === currentUid;
    const isPlayer2 = challenge.player2 === currentUid;

    if (!isPlayer1 && !isPlayer2) {
      return res.status(403).json({
        success: false,
        message: "اجازه دسترسی به این اتاق رو نداری."
      });
    }

    if (
      !["accepted", "completed", "stopped"].includes(
        challenge.status
      )
    ) {
      return res.status(409).json({
        success: false,
        status: challenge.status,
        message: "چالش هنوز توسط هر دو نفر پذیرفته نشده."
      });
    }

    const opponentUid = isPlayer1
      ? challenge.player2
      : challenge.player1;

    const opponentSnapshot = await adminDb
      .collection("users")
      .doc(opponentUid)
      .get();

    const opponent = opponentSnapshot.exists
      ? opponentSnapshot.data()
      : {};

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

    const currentStage = completed || stopped
      ? myProgress.stage || 4
      : Math.floor(nextQuestion / 5) + 1;

    const currentQuestion = completed || stopped
      ? 4
      : nextQuestion % 5;

    return res.status(200).json({
      success: true,

      challenge: {
        challengeId,
        status: challenge.status,

        myProgress: {
          nextQuestion,
          currentStage,
          currentQuestion,
          completed,
          stopped,
          decision: myProgress.decision || null
        },

        opponentProgress: {
          completed: opponentProgress.completed === true,
          stopped: opponentProgress.stopped === true
        },

        bothCompleted:
          challenge.status === "completed",

        resultAvailable:
          challenge.status === "completed" ||
          challenge.status === "stopped"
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

