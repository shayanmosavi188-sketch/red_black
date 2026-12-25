import { LEVELS } from "./invite-levels.js";
const $ = id => document.getElementById(id);
const titles = { personality: "شخصیت", style: "استایل", interests: "علاقه‌ها", redFlags: "🚩 خط قرمزها" };
function el(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

let level = "1";

for (const [key, item] of Object.entries(LEVELS)) {
  const label = el("label", "", $("levels"));
  const input = el("input", "", label);
  input.type = "radio";
  input.name = "level";
  input.checked = key === level;
  input.onchange = () => { level = key; $("done").hidden = true; };
  el("strong", item.name, label);
  el("small", item.hint, label);
}

async function api(options) {
  const response = await fetch("/api/profile?action=card", { credentials: "same-origin", ...options });
  if (response.status === 401) location.href = "login.html";
  const data = await response.json();
  if (!data.success) throw new Error(data.message);
  return data;
}

api().then(({ items }) => {
  for (const [key, values] of Object.entries(items)) {
    if (!values.length) continue;
    const group = el("fieldset", "", $("bio"));
    el("legend", titles[key], group);
    for (const value of values) {
      const label = el("label", "", group);
      const input = el("input", "", label);
      input.type = "checkbox";
      input.name = key;
      input.value = value;
      el("span", value, label);
    }
  }
  if (!$("bio").children.length) el("p", "هنوز پروفایلت کامل نیست؛ اول پروفایل و خط قرمزها رو پر کن.", $("bio"));
}).catch(error => { $("status").textContent = error.message; });

$("create").onclick = async () => {
  const bio = {};
  document.querySelectorAll("#bio input:checked").forEach(i => (bio[i.name] ||= []).push(i.value));
  $("create").disabled = true;
  try {
    const { id } = await api({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level: Number(level), bio })
    });
    const url = `${location.origin}/invite-card.html?id=${id}`;
    $("link").value = url;
    $("preview").href = url;
    $("answer").href = `invite.html?level=${level}`;
    $("done").hidden = false;
    $("status").textContent = "دعوت‌نامه ساخته شد.";
  } catch (error) {
    $("status").textContent = error.message;
  }
  $("create").disabled = false;
};

$("share").onclick = async () => {
  try {
    if (navigator.share) await navigator.share({ title: "Red Black", url: $("link").value });
    else {
      await navigator.clipboard.writeText($("link").value);
      $("status").textContent = "لینک کپی شد.";
    }
  } catch (error) {}
};
