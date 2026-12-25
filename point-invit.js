import { LEVELS } from "./invite-levels.js";
const baseQuestions = [
  {
    id: "c1",
    category: "اولین برداشت",
    label: "اولین برداشت",
    topic: "اولین برداشت",
    title: "وقتی یکی رو برای اولین بار می‌بینی، اول چی توجهت رو جلب می‌کنه؟",
    options: [
      { id: "c1o1", text: "لبخند و انرژی‌ش 😊" },
      { id: "c1o2", text: "طرز لباس پوشیدنش" },
      { id: "c1o3", text: "طرز حرف زدنش" },
      { id: "c1o4", text: "نگاهش و حال‌وهوایی که داره" }
    ]
  },
  {
    id: "c2",
    category: "گرم گرفتن",
    label: "گرم گرفتن",
    topic: "گرم گرفتن",
    title: "با یه آدم تازه چطوری گرم می‌گیری؟",
    options: [
      { id: "c2o1", text: "با یه شوخی باحال 😄" },
      { id: "c2o2", text: "یه سؤال کنجکاوانه ازش می‌پرسم" },
      { id: "c2o3", text: "از علاقه‌های مشترک شروع می‌کنم" },
      { id: "c2o4", text: "کم‌کم؛ به زمان نیاز دارم" }
    ]
  },
  {
    id: "c3",
    category: "آهنگ",
    label: "موسیقی",
    topic: "آهنگ",
    title: "پلی‌لیست این روزهات بیشتر کدوم حال‌وهواست؟",
    options: [
      { id: "c3o1", text: "احساسی و دل‌نشین 🎧" },
      { id: "c3o2", text: "شاد و پرانرژی" },
      { id: "c3o3", text: "آروم و چیل" },
      { id: "c3o4", text: "متفاوت و کمتر شنیده‌شده" }
    ]
  },
  {
    id: "c4",
    category: "شوخی",
    label: "حس شوخ‌طبعی",
    topic: "شوخی",
    title: "دوست داری طرفت چه مدل بامزه باشه؟",
    options: [
      { id: "c4o1", text: "شوخ‌طبع و بذله‌گو" },
      { id: "c4o2", text: "کنایه‌ای و باهوش" },
      { id: "c4o3", text: "بامزه ولی نه زیاد" },
      { id: "c4o4", text: "فقط بخنده، بامزگی با من 😎" }
    ]
  },
  {
    id: "c5",
    category: "قرار اول",
    label: "قرار اول",
    topic: "قرار اول",
    title: "قرار اولتون کجا باشه؟",
    options: [
      { id: "c5o1", text: "کافه و یه گپ بی‌دغدغه ☕" },
      { id: "c5o2", text: "قدم زدن و بستنی" },
      { id: "c5o3", text: "یه جای متفاوت و غافلگیرکننده" },
      { id: "c5o4", text: "سینما یا یه برنامه‌ی فان" }
    ]
  },
  {
    id: "c6",
    category: "پیام دادن",
    label: "پیام دادن",
    topic: "پیام دادن",
    title: "پیام دادن تو رابطه رو چطوری دوست داری؟",
    options: [
      { id: "c6o1", text: "همیشه پیام بدیم و حرف بزنیم" },
      { id: "c6o2", text: "وقتی حرفی برای گفتن داریم" },
      { id: "c6o3", text: "ویس و تماس بهتره" },
      { id: "c6o4", text: "رو در رو از همه بهتره" }
    ]
  },
  {
    id: "c7",
    category: "توجه کوچیک",
    label: "کوچیک ولی مهم",
    topic: "توجه کوچیک",
    title: "کدوم کار کوچیک بیشتر دلت رو می‌بره؟",
    options: [
      { id: "c7o1", text: "یادش باشه چی دوست دارم" },
      { id: "c7o2", text: "یه پیام بی‌دلیل وسط روز 💌" },
      { id: "c7o3", text: "یه سورپرایز کوچیک" },
      { id: "c7o4", text: "وقت گذاشتن برای من" }
    ]
  },
  {
    id: "c8",
    category: "ابراز علاقه",
    label: "جرئت",
    topic: "ابراز علاقه",
    title: "اگه از یکی خوشت بیاد، چطوری بروزش می‌دی؟",
    options: [
      { id: "c8o1", text: "مستقیم می‌گم" },
      { id: "c8o2", text: "با رفتارم نشون می‌دم" },
      { id: "c8o3", text: "منتظر می‌مونم خودش بفهمه" },
      { id: "c8o4", text: "یه بهونه‌ی باحال پیدا می‌کنم 😉" }
    ]
  },
  {
    id: "c9",
    category: "خط قرمز",
    label: "خط قرمز",
    topic: "خط قرمز",
    title: "تو آشنایی‌های اول کدوم رفتار بدترین حسه؟",
    options: [
      { id: "c9o1", text: "دروغ گفتن" },
      { id: "c9o2", text: "سرد و بی‌تفاوت بودن" },
      { id: "c9o3", text: "عجله و زیاده‌روی" },
      { id: "c9o4", text: "بی‌احترامی" }
    ]
  },
  {
    id: "c10",
    category: "رابطه‌ی ایده‌آل",
    label: "رابطه‌ی ایده‌آل",
    topic: "رابطه‌ی ایده‌آل",
    title: "رابطه‌ی ایده‌آلت بیشتر شبیه کدومه؟",
    options: [
      { id: "c10o1", text: "بهترین دوستِ عاشق 💞" },
      { id: "c10o2", text: "ماجراجویی با هم" },
      { id: "c10o3", text: "آرامش و امنیت" },
      { id: "c10o4", text: "هیجان و کشف همدیگه" }
    ]
  }
];

// پیدا کردن یک سؤال با شناسه


// پیدا کردن متن یک گزینه با شناسه
export function getInviteOption(optionId) {
  for (const question of inviteQuestions) {
    const option = question.options.find(item => item.id === optionId);

    if (option) {
      return option;
    }
  }

  return null;
}

function readLevel() {
  if (typeof window === "undefined") return "";
  let level = new URLSearchParams(window.location.search).get("level");
  try {
    if (level) sessionStorage.setItem("redBlackInviteLevel", level);
    else if (sessionStorage.getItem("redBlackInviter")) level = sessionStorage.getItem("redBlackInviteLevel");
  } catch (error) {}
  return LEVELS[level] ? level : "";
}

export const inviteLevel = readLevel();
export const inviteQuestions = LEVELS[inviteLevel]?.questions || baseQuestions;
export const allInviteQuestions = [
  ...baseQuestions,
  ...Object.values(LEVELS).flatMap(item => item.questions)
];
export const getInviteQuestion = id =>
  allInviteQuestions.find(question => question.id === id) || null;

