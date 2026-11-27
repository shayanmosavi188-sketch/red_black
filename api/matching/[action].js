import event from "../../lib/matching/event.js";
import ranking from "../../lib/matching/ranking.js";

const handlers = { event, ranking };

export default async function handler(req, res) {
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

  return run(req, res);
}
