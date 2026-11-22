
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

    const { challengeId, stage, questionIndex } = req.body || {};

    if (
      typeof challengeId !== "string" ||
      !challengeId.trim() ||
      !Number.isInteger(stage) ||
      stage < 1 ||
      stage > 4 ||
      !Number.isInteger(questionIndex) ||
      questionIndex < 0 ||
      questionIndex > 4
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات درخواست معتبر نیست."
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
      const answers = challenge.answers?.[answerKey] || {};

      const bothAnswered =
        Boolean(answers[challenge.player1]) &&
        Boolean(answers[challenge.player2]);

      if (!bothAnswered) {
        throw new Error("ANSWERS_NOT_COMPLETE");
      }

      const acknowledgements =
        challenge.revealedAcks?.[answerKey] || {};

      if (acknowledgements[currentUid]) {
        return {
          advanced: false,
          waitingForOpponent: true,
          stage,
          questionIndex
        };
      }

      const opponentUid =
        challenge.player1 === currentUid
          ? challenge.player2
          : challenge.player1;

      const opponentReady =
        Boolean(acknowledgements[opponentUid]);

      if (!opponentReady) {
        transaction.update(challengeRef, {
          [`revealedAcks.${answerKey}.${currentUid}`]: true,
          updatedAt: FieldValue.serverTimestamp()
        });

        return {
          advanced: false,
          waitingForOpponent: true,
          stage,
          questionIndex
        };
      }

      // هر دو نفر تأیید کرده‌اند.
      const isLastQuestion =
        stage === 4 && questionIndex === 4;

      if (isLastQuestion) {
        transaction.update(challengeRef, {
          status: "completed",
          completedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp()
        });

        return {
          advanced: true,
          completed: true,
          stage,
          questionIndex
        };
      }

      let nextStage = stage;
      let nextQuestion = questionIndex + 1;

      if (nextQuestion > 4) {
        nextStage++;
        nextQuestion = 0;
      }

      transaction.update(challengeRef, {
        currentStage: nextStage,
        currentQuestion: nextQuestion,
        updatedAt: FieldValue.serverTimestamp()
      });

      return {
        advanced: true,
        completed: false,
        stage: nextStage,
        questionIndex: nextQuestion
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
      CHALLENGE_NOT_ACTIVE: [409, "چالش فعال نیست."],
      QUESTION_MISMATCH: [409, "سؤال فعلی تغییر کرده است."],
      ANSWERS_NOT_COMPLETE: [409, "هنوز هر دو نفر جواب نداده‌اند."]
    };

    const knownError = errors[error.message];

    if (knownError) {
      return res.status(knownError[0]).json({
        success: false,
        message: knownError[1]
      });
    }

    console.error("Challenge advance error:", error);

    return res.status(500).json({
      success: false,
      message: "رفتن به سؤال بعدی با مشکل مواجه شد."
    });
  }
}

