
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";

export default async function handler(req, res) {
  if (req.method !== "POST") {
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

    const {
      challengeId,
      stage,
      questionIndex,
      answer
    } = req.body || {};

    if (
      typeof challengeId !== "string" ||
      !challengeId.trim() ||
      !Number.isInteger(stage) ||
      stage < 1 ||
      stage > 4 ||
      !Number.isInteger(questionIndex) ||
      questionIndex < 0 ||
      questionIndex > 4 ||
      typeof answer !== "string" ||
      !answer.trim() ||
      answer.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات پاسخ معتبر نیست."
      });
    }

    const challengeRef = adminDb
      .collection("challenges")
      .doc(challengeId);

    const result = await adminDb.runTransaction(async transaction => {
      const snapshot = await transaction.get(challengeRef);

      if (!snapshot.exists) {
        throw new Error("CHALLENGE_NOT_FOUND");
      }

      const challenge = snapshot.data();

      if (
        challenge.player1 !== currentUid &&
        challenge.player2 !== currentUid
      ) {
        throw new Error("NOT_AUTHORIZED");
      }

      if (challenge.status !== "accepted") {
        throw new Error("CHALLENGE_NOT_ACTIVE");
      }

      if (
        challenge.currentStage !== stage ||
        challenge.currentQuestion !== questionIndex
      ) {
        throw new Error("QUESTION_MISMATCH");
      }

      const answerKey = `${stage}_${questionIndex}`;

      const questionAnswers =
        challenge.answers?.[answerKey] || {};

      if (questionAnswers[currentUid]) {
        throw new Error("ALREADY_ANSWERED");
      }

      const updatedAnswers = {
        ...questionAnswers,
        [currentUid]: answer.trim()
      };

      const bothAnswered =
        Boolean(updatedAnswers[challenge.player1]) &&
        Boolean(updatedAnswers[challenge.player2]);

      let revealedAnswers = null;

      // تمام خواندن‌ها قبل از نوشتن انجام می‌شوند.
      if (bothAnswered) {
        const [player1Snapshot, player2Snapshot] =
          await Promise.all([
            transaction.get(
              adminDb.collection("users").doc(challenge.player1)
            ),
            transaction.get(
              adminDb.collection("users").doc(challenge.player2)
            )
          ]);

        const player1 = player1Snapshot.exists
          ? player1Snapshot.data()
          : {};

        const player2 = player2Snapshot.exists
          ? player2Snapshot.data()
          : {};

        revealedAnswers = {
          player1: {
            name: player1.firstName || "بازیکن اول",
            answer: updatedAnswers[challenge.player1]
          },
          player2: {
            name: player2.firstName || "بازیکن دوم",
            answer: updatedAnswers[challenge.player2]
          }
        };
      }

      transaction.update(challengeRef, {
        [`answers.${answerKey}.${currentUid}`]: answer.trim(),
        updatedAt: FieldValue.serverTimestamp()
      });

      return {
        bothAnswered,
        answers: revealedAnswers
      };
    });

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (error) {
    const errors = {
      CHALLENGE_NOT_FOUND: [404, "چالش پیدا نشد."],
      NOT_AUTHORIZED: [403, "اجازه دسترسی نداری."],
      CHALLENGE_NOT_ACTIVE: [409, "چالش هنوز شروع نشده."],
      QUESTION_MISMATCH: [409, "این سؤال فعال نیست."],
      ALREADY_ANSWERED: [409, "قبلاً جواب دادی."]
    };

    const knownError = errors[error.message];

    if (knownError) {
      return res.status(knownError[0]).json({
        success: false,
        message: knownError[1]
      });
    }

    console.error("Challenge answer error:", error);

    return res.status(500).json({
      success: false,
      message: "ثبت پاسخ با مشکل مواجه شد."
    });
  }
}

