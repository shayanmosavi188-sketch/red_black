import { attachSessionToHeaders } from "../../lib/session.js";
// هر بخش چالش فقط وقتی لازم شد بارگذاری می‌شه؛
// اگه یکی از فایل‌ها مشکل داشته باشه، فقط همون بخش خطا می‌ده، نه همه‌ی بخش‌ها.
// (مسیرها باید ثابت نوشته بشن تا Vercel فایل‌ها رو توی بسته بذاره.)
const loaders = {
  answer: () => import("../../lib/challenge/answer.js"),
  create: () => import("../../lib/challenge/create.js"),
  history: () => import("../../lib/challenge/history.js"),
  incoming: () => import("../../lib/challenge/incoming.js"),
  notifications: () => import("../../lib/challenge/notifications.js"),
  respond: () => import("../../lib/challenge/respond.js"),
  result: () => import("../../lib/challenge/result.js"),
  room: () => import("../../lib/challenge/room.js"),
  state: () => import("../../lib/challenge/state.js"),
  summary: () => import("../../lib/challenge/summary.js")
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const action = Array.isArray(req.query.action)
    ? req.query.action[0]
    : req.query.action;

  const load = Object.prototype.hasOwnProperty.call(loaders, action)
    ? loaders[action]
    : null;

  if (!load) {
    return res.status(404).json({
      success: false,
      message: "مسیر پیدا نشد."
    });
  }

  let run;

  try {
    const module = await load();

    run = module.default;
  } catch (error) {
    console.error("Challenge module load error (" + action + "):", error);

    // موقت: دلیل خطا برای پیدا کردن فایل خراب (بعد از رفع مشکل می‌شه حذفش کرد)
    return res.status(500).json({
      success: false,
      message:
        "بخش «" + action + "» بالا نیامد: " +
        String((error && error.message) || error).slice(0, 200)
    });
  }

  // موقت: احراز هویت با کوکی نشست برای توابع قدیمی
  attachSessionToHeaders(req);

  return run(req, res);
}
