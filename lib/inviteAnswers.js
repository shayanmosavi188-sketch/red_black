import { allInviteQuestions, getInviteQuestion } from "../point-invit.js";

export const POINTS_PER_ANSWER = 10;

// ورودی خام کاربر رو با جدول سؤال‌ها تطبیق می‌ده و فقط داده‌ی معتبر برمی‌گردونه.
// هر سؤال حداکثر یک جواب داره و گزینه باید متعلق به همون سؤال باشه.
// اگه چیزی نامعتبر باشه null برمی‌گردونه.
export function buildInviteAnswers(rawAnswers) {
  if (!Array.isArray(rawAnswers) || rawAnswers.length > allInviteQuestions.length) {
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
const groupOf = id => (/^l\dq/.test(id) ? id.slice(0, 2) : "base");

// پیشرفت بر اساس سطحِ آخرین جواب حساب می‌شه
export function summarizeInviteAnswers(answers) {
  const group = answers.length ? groupOf(answers.at(-1).questionId) : "base";
  const total = allInviteQuestions.filter(q => groupOf(q.id) === group).length;
  const done = answers.filter(a => groupOf(a.questionId) === group).length;

  return {
    score: answers.length * POINTS_PER_ANSWER,
    progress: Math.round((done / total) * 100),
    total
  };
}

// جواب‌های سطح‌های دیگه پاک نمی‌شن
export function mergeByLevel(stored, incoming) {
  const groups = new Set(incoming.map(a => groupOf(a.questionId)));
  return [...stored.filter(a => !groups.has(groupOf(a.questionId))), ...incoming];
}

export const inLevel = (answer, level) =>
  groupOf(answer.questionId) === (level ? `l${level}` : "base");
