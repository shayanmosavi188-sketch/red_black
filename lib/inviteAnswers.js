import { inviteQuestions, getInviteQuestion } from "../point-invit.js";

export const POINTS_PER_ANSWER = 10;

// ورودی خام کاربر رو با جدول سؤال‌ها تطبیق می‌ده و فقط داده‌ی معتبر برمی‌گردونه.
// هر سؤال حداکثر یک جواب داره و گزینه باید متعلق به همون سؤال باشه.
// اگه چیزی نامعتبر باشه null برمی‌گردونه.
export function buildInviteAnswers(rawAnswers) {
  if (!Array.isArray(rawAnswers) || rawAnswers.length > inviteQuestions.length) {
    return null;
  }

  const seen = new Set();
  const result = [];

  for (const item of rawAnswers) {
    if (
      !item ||
      typeof item.questionId !== "string" ||
      typeof item.optionId !== "string"
    ) {
      return null;
    }

    const question = getInviteQuestion(item.questionId);

    if (!question || seen.has(question.id)) {
      return null;
    }

    const option = question.options.find(
      (candidate) => candidate.id === item.optionId
    );

    if (!option) {
      return null;
    }

    seen.add(question.id);

    result.push({
      questionId: question.id,
      category: question.category,
      optionId: option.id,
      optionText: option.text
    });
  }

  return result;
}

// امتیاز و درصد همیشه از روی تعداد جواب‌های معتبر حساب می‌شن، نه از ورودی کاربر
export function summarizeInviteAnswers(answers) {
  return {
    score: answers.length * POINTS_PER_ANSWER,
    progress: Math.round((answers.length / inviteQuestions.length) * 100),
    total: inviteQuestions.length
  };
}
