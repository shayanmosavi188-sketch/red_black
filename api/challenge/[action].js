import advance from "../../lib/challenge/advance.js";
import answer from "../../lib/challenge/answer.js";
import create from "../../lib/challenge/create.js";
import incoming from "../../lib/challenge/incoming.js";
import respond from "../../lib/challenge/respond.js";
import result from "../../lib/challenge/result.js";
import room from "../../lib/challenge/room.js";
import state from "../../lib/challenge/state.js";
import { attachSessionToHeaders } from "../../lib/session.js";

const handlers = {
  advance,
  answer,
  create,
  incoming,
  respond,
  result,
  room,
  state
};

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
