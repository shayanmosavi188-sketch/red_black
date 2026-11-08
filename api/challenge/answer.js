
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";

const QUESTIONS_PER_STAGE = 5;
const TOTAL_STAGES = 4;
const TOTAL_QUESTIONS = QUESTIONS_PER_STAGE * TOTAL_STAGES;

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
      answer,
      decision
    } = req.body || {};

    if (
      typeof challengeId !== "string" ||
      !challengeId.trim() ||
      !Number.isInteger(stage) ||
      stage < 1 ||
      stage > TOTAL_STAGES ||
      !Number.isInteger(questionIndex) ||
      questionIndex < 0 ||
      questionIndex >= QUESTIONS_PER_STAGE ||
      typeof answer !== "string" ||
      !answer.trim() ||
      answer.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات پاسخ معتبر نیست."
      });
    }

    // سؤال پنجم هر مرحله فقط تصمیم مثبت یا منفی است.
    const isDecisionQuestion = questionIndex === 4;

    if (
      isDecisionQuestion &&
      !["yes", "no"].includes(decision)
    ) {
      return res.status(400).json({
        success: false,
        message: "تصمیم ادامه دادن معتبر نیست."
      });
    }

    if (!isDecisionQuestion && decision !== undefined) {
      return res.status(400).json({
        success: false,
        message: "تصمیم فقط برای سؤال پایانی مرحله مجاز است."
      });
    }

    const questionNumber =
      (stage - 1) * QUESTIONS_PER_STAGE + questionIndex;

    const challengeRef = adminDb
      .collection("challenges")
      .doc(challengeId);

    const result = await adminDb.runTransaction(
      async transaction => {
        const snapshot = await transaction.get(challengeRef);

        if (!snapshot.exists) {
          throw new Error("CHALLENGE_NOT_FOUND");
        }

        const challenge = snapshot.data();

        const isPlayer1 = challenge.player1 === currentUid;
        const isPlayer2 = challenge.player2 === currentUid;

        if (!isPlayer1 && !isPlayer2) {
          throw new Error("NOT_AUTHORIZED");
        }

        if (challenge.status !== "accepted") {
          throw new Error("CHALLENGE_NOT_ACTIVE");
        }

        const progressField = isPlayer1
          ? "player1Progress"
          : "player2Progress";

        const myProgress = challenge[progressField] || {
          nextQuestion: 0,
          answers: {},
          completed: false,
          stopped: false
        };

        if (myProgress.completed || myProgress.stopped) {
          throw new Error("PATH_ALREADY_FINISHED");
        }

        if (questionNumber !== myProgress.nextQuestion) {
          if (questionNumber < myProgress.nextQuestion) {
            throw new Error("ALREADY_ANSWERED");
          }

          throw new Error("QUESTION_MISMATCH");
        }

        const updatedAnswers = {
          ...myProgress.answers,
          [questionNumber]: {
            stage,
            questionIndex,
            answer: answer.trim(),
            ...(isDecisionQuestion ? { decision } : {})
          }
        };

        let nextQuestion = questionNumber + 1;
        let completed = false;
        let stopped = false;

        if (isDecisionQuestion) {
          if (decision === "no") {
            stopped = true;
          } else if (stage === TOTAL_STAGES) {
            completed = true;
          }
        }

        const updatedProgress = {
          nextQuestion,
          answers: updatedAnswers,
          completed,
          stopped,
          stage,
          decision: isDecisionQuestion ? decision : null,
          updatedAt: new Date().toISOString()
        };

        const otherProgress = isPlayer1
          ? challenge.player2Progress || {}
          : challenge.player1Progress || {};

        const otherFinished =
          otherProgress.completed === true ||
          otherProgress.stopped === true;

        const bothFinished =
          (completed || stopped) && otherFinished;

        const updateData = {
          [progressField]: updatedProgress,
          updatedAt: FieldValue.serverTimestamp()
        };

        if (bothFinished) {
          updateData.status = "completed";
          updateData.completedAt = FieldValue.serverTimestamp();
        }

        transaction.update(challengeRef, updateData);

        return {
          myProgress: {
            nextQuestion,
            completed,
            stopped,
            stage,
            decision: isDecisionQuestion ? decision : null
          },
          bothFinished,
          resultAvailable: bothFinished
        };
      }
    );

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (error) {
    const errors = {
      CHALLENGE_NOT_FOUND: [404, "چالش پیدا نشد."],
      NOT_AUTHORIZED: [403, "اجازه دسترسی نداری."],
      CHALLENGE_NOT_ACTIVE: [409, "چالش فعال نیست."],
      QUESTION_MISMATCH: [409, "ترتیب سؤال‌ها معتبر نیست."],
      ALREADY_ANSWERED: [409, "این سؤال قبلاً پاسخ داده شده."],
      PATH_ALREADY_FINISHED: [409, "مسیر آزمون تو قبلاً تمام شده."]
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



