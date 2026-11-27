import event from "../../lib/matching/event.js";
import ranking from "../../lib/matching/ranking.js";
import { attachSessionToHeaders } from "../../lib/session.js";

const handlers = { event, ranking };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const action = Array.isArray(req.query.action)
    ? req.query.action[0]
    : req.query.action;

  const run = Object.prototype.hasOwnProperty.call(handlers, action)
    ? handlers[action]
    : null;

  if (!run) {
    return res.status(404).json({
      success: false,
      message: "مسیر پیدا نشد."
    });
  }

  // موقت: احراز هویت با کوکی نشست برای توابع قدیمی
  attachSessionToHeaders(req);

  return run(req, res);
}
