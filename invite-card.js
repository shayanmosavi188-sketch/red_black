import { LEVELS } from "./invite-levels.js";
const $ = id => document.getElementById(id);
const titles = { personality: "شخصیت", style: "استایل", interests: "علاقه‌ها", redFlags: "🚩 خط قرمزها" };
function el(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

const id = new URLSearchParams(location.search).get("id") || "";

fetch(`/api/profile?action=card&id=${encodeURIComponent(id)}`)
  .then(r => r.json())
  .then(card => {
    if (!card.success) throw new Error(card.message);
    $("title").textContent = `${card.name} دعوتت کرده`;
    $("level").textContent = `سطح ${LEVELS[card.level].name}: ${LEVELS[card.level].hint}`;
    for (const [key, values] of Object.entries(card.bio)) {
      if (!values.length) continue;
      el("h2", titles[key], $("bio"));
      const ul = el("ul", "", $("bio"));
      values.forEach(v => el("li", v, ul));
    }
    $("start").href = `invite.html?ref=${encodeURIComponent(card.ref)}&level=${card.level}`;
    $("card").hidden = false;
  })
  .catch(error => { $("status").textContent = error.message || "کارت باز نشد."; });
