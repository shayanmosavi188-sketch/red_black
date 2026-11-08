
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
          waitingForOpponent: !(
            acknowledgements[challenge.player1] &&
            acknowledgements[challenge.player2]
          ),
          stage: challenge.currentStage,
          questionIndex: challenge.currentQuestion
        };
      }

      const bothReady =
        Boolean(acknowledgements[challenge.player1]) &&
        Boolean(acknowledgements[challenge.player2]);

      if (!bothReady) {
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

      // در حالت عادی این بخش با تأیید دومین نفر اجرا می‌شود.
      return {
        advanced: false,
        waitingForOpponent: true,
        stage,
        questionIndex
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
      message: "رفتن به مرحله بعد با مشکل مواجه شد."
    });
  }
}
