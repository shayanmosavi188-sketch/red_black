} catch (error) {
    showError(error.message);
    console.error("Load challenge result:", error);
  }
}

// =====================================
// نتیجه‌ی نهایی: شباهت، تفاوت، درصد موفقیت و دکمه‌ی گفتگو
// =====================================

const compatSection = document.getElementById("compatSection");
const compatPercent = document.getElementById("compatPercent");
const compatSummary = document.getElementById("compatSummary");
const compatSimilar = document.getElementById("compatSimilar");
const compatDifferent = document.getElementById("compatDifferent");
const compatChatButton = document.getElementById("compatChatButton");
const compatStopFill = document.getElementById("compatStopFill");
const compatStopEmpty = document.getElementById("compatStopEmpty");

const fa = value => Number(value).toLocaleString("fa-IR");

let compatOpponent = null;
let compatFrame = null;

function setCompatHeart(percent) {
  const clamped = Math.min(100, Math.max(0, percent));

  compatStopFill.setAttribute("offset", String(clamped / 100));
  compatStopEmpty.setAttribute("offset", String(clamped / 100));

  compatPercent.textContent = ${fa(Math.round(clamped))}٪;
}

function animateCompatHeart(target) {
  cancelAnimationFrame(compatFrame);

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    setCompatHeart(target);
    return;
  }

  const start = performance.now();

  const tick = now => {
    const progress = Math.min(1, (now - start) / 900);

    setCompatHeart(target * (1 - Math.pow(1 - progress, 3)));

    if (progress < 1) compatFrame = requestAnimationFrame(tick);
  };

  compatFrame = requestAnimationFrame(tick);
}

function questionText(number) {
  const stage = stages[Math.floor(number / 5)];

  return stage?.questions?.[number % 5]?.text || "";
}

function fillCompatList(list, items, build, emptyText) {
  list.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = emptyText;
    list.appendChild(empty);
    return;
  }

  items.forEach(item => list.appendChild(build(item)));
}

function compatItem(title, lines) {
  const element = document.createElement("li");

  const strong = document.createElement("strong");
  strong.textContent = title;

  element.appendChild(strong);

  lines.forEach(line => {
    const row = document.createElement("div");
    row.textContent = line;
    element.appendChild(row);
  });

  return element;
}

function summarize(data) {
  const name = data.opponent.firstName || "طرف مقابل";

  if (data.comparable === 0) {
    return برای مقایسه‌ی جواب‌ها اطلاعات کافی نبود؛ این درصد فقط از تمایل مشترک شما به ادامه‌ی مرحله‌ها اومده.;
  }

  return تو و ${name} توی ${fa(data.similar.length)} سؤال از ${fa(data.comparable)} سؤال جواب یکسان دادید و ${fa(data.continuedTogether)} از ${fa(data.totalStages)} مرحله رو با هم ادامه دادید.;
}

async function loadCompat() {
  try {
    const data = await apiRequest(
      /api/challenge/summary?challengeId=${encodeURIComponent(challengeId)}
    );

    if (!data.success) return;

    compatOpponent = data.opponent;

    compatSummary.textContent = summarize(data);

    fillCompatList(
      compatSimilar,
      data.similar,
      item =>
        compatItem(questionText(item.question), [هر دو: ${item.answer}]),
      "هنوز سؤالی نبود که جواب یکسان داده باشید."
    );

    fillCompatList(
      compatDifferent,
      data.different,
      item =>
        compatItem(questionText(item.question), [
          تو: ${item.mine},
          ${data.opponent.firstName || "طرف مقابل"}: ${item.theirs}
        ]),
      "تفاوت مهمی بین جواب‌هاتون پیدا نشد! 😍"
    );

    compatSection.hidden = false;

    animateCompatHeart(data.percent);
  } catch (error) {
    // نتیجه‌ی نهایی اختیاریه؛ اگه نیومد بقیه‌ی صفحه سالم می‌مونه
    console.warn("Compat summary error:", error);
  }
}

compatChatButton.addEventListener("click", () => {
  if (!compatOpponent?.id) return;
