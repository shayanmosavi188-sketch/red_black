
import { auth, db } from "./firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

// ==============================
// مجموعه سؤال‌ها
// ==============================

const questionSets = {
  female: [
    {
      category: "type",
      id: "style",
      title: "آقاییت قراره با چه تیپی بیاد سر قرار؟",
      description: "ببینیم کدوم استایل بیشتر به دلت می‌شینه 😏",
      options: [
        ["sporty", "اسپرت و خفن 👟"],
        ["old_money", "Old Money 🕶️"],
        ["streetwear", "لش و خیابونی 🧢"],
        ["dark", "مشکی‌پوش و مرموز 🖤"],
        ["formal", "رسمی و شیک 🤵"],
        ["artistic", "هنری و خاص 🎨"]
      ]
    },
    {
      category: "type",
      id: "hair",
      title: "کراشت موهاشو چه مدلی بزنه؟",
      description: "انتخاب با توئه، سخت نگیر 😂",
      options: [
        ["curly", "فر و حالت‌دار"],
        ["short", "کوتاه و مرتب"],
        ["long", "بلند و خاص"],
        ["fade", "فید و مدل‌دار"],
        ["natural", "ساده و طبیعی"],
        ["any", "هر مدلی که بهش بیاد"]
      ]
    },
    {
      category: "type",
      id: "personality",
      title: "آقای جذاب قصه‌مون چه اخلاقی داشته باشه؟",
      description: "شخصیتش از همه‌چی مهم‌تره ❤️",
      options: [
        ["funny", "شوخ و بامزه"],
        ["calm", "آروم و منطقی"],
        ["energetic", "پر انرژی و پایه"],
        ["kind", "مهربون و خوش‌برخورد"],
        ["confident", "مستقل و بااعتمادبه‌نفس"],
        ["mysterious", "مرموز و کم‌حرف"]
      ]
    },
    {
      category: "type",
      id: "date",
      title: "قرار باشه دلتو ببره، کجا ببرتت؟",
      description: "اولین قرار رؤیاییت کجاست؟",
      options: [
        ["cafe", "کافه دنج ☕"],
        ["drive", "دور دور 🚗"],
        ["amusement", "شهربازی 🎡"],
        ["restaurant", "رستوران 🍽️"],
        ["walk", "پیاده‌روی و گپ 🌙"],
        ["travel", "یه سفر هیجان‌انگیز ✈️"]
      ]
    },
    {
      category: "type",
      id: "behavior",
      title: "کدوم حرکت آقاییت قند تو دلت آب می‌کنه؟",
      description: "اینجا سلیقه واقعیت رو رو کن!",
      options: [
        ["remembers", "جزئیات رو یادش بمونه"],
        ["humor", "همیشه پایه خنده باشه"],
        ["honest", "با‌هات صادق باشه"],
        ["attentive", "بهت توجه کنه"],
        ["supportive", "حمایتت کنه"],
        ["surprise", "سورپرایزت کنه"]
      ]
    },
    {
      category: "type",
      id: "hobbies",
      title: "آقاییت بیشتر اهل چه تفریحیه؟",
      description: "هم‌فاز بودن خیلی مهمه!",
      options: [
        ["gaming", "گیم و تکنولوژی 🎮"],
        ["art", "موسیقی و هنر 🎧"],
        ["sports", "ورزش و هیجان ⚽"],
        ["movies", "فیلم و سریال 🎬"],
        ["nature", "طبیعت‌گردی 🌲"],
        ["cafe", "کافه و دورهمی ☕"]
      ]
    },
    {
      category: "type",
      id: "attention",
      title: "کدوم مدل توجه بیشتر به دلت می‌شینه؟",
      description: "هرکسی یه زبان محبت داره!",
      options: [
        ["words", "حرف‌های قشنگ"],
        ["time", "وقت گذاشتن"],
        ["gifts", "هدیه‌های کوچیک"],
        ["help", "کمک و حمایت"],
        ["messages", "پیام‌های بامزه"],
        ["details", "به‌خاطر سپردن جزئیات"]
      ]
    },
    {
      category: "type",
      id: "qualities",
      title: "جناب خاص چه ویژگی‌ای داشته باشه؟",
      description: "آخرین انتخاب از بخش تایپ!",
      options: [
        ["smart", "باهوش و اهل گفتگو"],
        ["creative", "خلاق و ایده‌پرداز"],
        ["adventurous", "ماجراجو"],
        ["trustworthy", "صبور و قابل اعتماد"],
        ["social", "خوش‌صحبت و اجتماعی"],
        ["ambitious", "هدفمند و پرتلاش"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag1",
      title: "کدوم حرکت آقاییت سریع می‌فرستتش تو لیست قرمز؟ 🚩",
      description: "اینا رو اصلاً نمی‌پسندی؟",
      options: [
        ["lying", "دروغ گفتن"],
        ["controlling", "کنترل‌گری"],
        ["disrespect", "بی‌احترامی"],
        ["broken_promises", "بدقولی همیشگی"],
        ["neglect", "بی‌توجهی عمدی"],
        ["boundaries", "نادیده گرفتن حد و مرز"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag2",
      title: "کدوم رفتار جناب دردسرساز رو مخته؟",
      description: "اینجا خط قرمزاتو مشخص کن!",
      options: [
        ["entitled", "همیشه طلبکاره"],
        ["irresponsible", "مسئولیت‌پذیر نیست"],
        ["comparing", "همیشه مقایسه می‌کنه"],
        ["dismissive", "حرف‌هات رو جدی نمی‌گیره"],
        ["judgmental", "زود قضاوت می‌کنه"],
        ["no_accountability", "اشتباهش رو قبول نمی‌کنه"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag3",
      title: "چه چیزی برات غیرقابل قبوله؟",
      description: "احترام و اعتماد شوخی‌بردار نیست!",
      options: [
        ["secrecy", "پنهان‌کاری"],
        ["mocking", "تمسخر احساسات"],
        ["pressure", "فشار آوردن برای کاری"],
        ["promises", "شکستن قول‌ها"],
        ["manipulation", "بازی دادن دیگران"],
        ["consent", "نادیده گرفتن رضایتت"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag4",
      title: "آخرین تیر خلاص به آقای دردسرساز چیه؟ 🚩",
      description: "بگو با کدوم رفتار کنار نمیای!",
      options: [
        ["no_apology", "عذرخواهی نمی‌کنه"],
        ["blaming", "همیشه دیگران رو مقصر می‌دونه"],
        ["privacy", "حریم خصوصی رو رعایت نمی‌کنه"],
        ["anger", "با عصبانیت برخورد می‌کنه"],
        ["words_actions", "حرف و عملش یکی نیست"],
        ["choices", "برای انتخاب‌هات احترام قائل نیست"]
      ]
    }
  ],

  male: [
    {
      category: "type",
      id: "style",
      title: "دوست داری دافت چی تن کنه؟ 😏",
      description: "ببینیم کدوم استایل بیشتر به چشمت میاد!",
      options: [
        ["sporty", "اسپرت و راحت 👟"],
        ["old_money", "Old Money و شیک 🕶️"],
        ["streetwear", "لش و خیابونی 🧢"],
        ["minimal", "مینیمال و ساده 🤍"],
        ["formal", "رسمی و مرتب ✨"],
        ["artistic", "هنری و متفاوت 🎨"]
      ]
    },
    {
      category: "type",
      id: "hair",
      title: "موهاشو چه مدلی بزنه که بگی وااای؟",
      description: "اینجا سلیقه‌تو رو کن 😂",
      options: [
        ["curly", "فر و حالت‌دار"],
        ["long", "بلند و خاص"],
        ["short", "کوتاه و مرتب"],
        ["ponytail", "بسته و جمع‌شده"],
        ["natural", "ساده و طبیعی"],
        ["any", "هر مدلی که بهش بیاد"]
      ]
    },
    {
      category: "type",
      id: "personality",
      title: "دختر موردعلاقه‌ت چه وایبی داشته باشه؟",
      description: "آروم، شیطون یا یه ترکیب جذاب؟ 😎",
      options: [
        ["funny", "شوخ و بامزه"],
        ["calm", "آروم و منطقی"],
        ["energetic", "پر انرژی و پایه"],
        ["kind", "مهربون و خوش‌برخورد"],
        ["confident", "مستقل و بااعتمادبه‌نفس"],
        ["mysterious", "مرموز و کم‌حرف"]
      ]
    },
    {
      category: "type",
      id: "date",
      title: "اگه بخوای یه قرار باحال بچینی، کجا می‌برین؟",
      description: "انتخاب کن ببینیم چه پلنی داری!",
      options: [
        ["cafe", "کافه دنج ☕"],
        ["drive", "دور دور 🚗"],
        ["amusement", "شهربازی 🎡"],
        ["restaurant", "رستوران 🍽️"],
        ["walk", "پیاده‌روی و گپ 🌙"],
        ["travel", "یه سفر هیجان‌انگیز ✈️"]
      ]
    },
    {
      category: "type",
      id: "behavior",
      title: "کدوم حرکتش بیشتر به دلت می‌شینه؟",
      description: "این سؤال یه کم مهمه‌ها!",
      options: [
        ["remembers", "جزئیات رو یادش بمونه"],
        ["humor", "پایه خنده و شوخی باشه"],
        ["honest", "صادق و روراست باشه"],
        ["attentive", "حواسش بهت باشه"],
        ["supportive", "هواتو داشته باشه"],
        ["surprise", "اهل سورپرایز باشه"]
      ]
    },
    {
      category: "type",
      id: "hobbies",
      title: "دوست داری بیشتر اهل چه تفریحی باشه؟",
      description: "ببینیم هم‌فازین یا نه!",
      options: [
        ["gaming", "گیم و تکنولوژی 🎮"],
        ["art", "موسیقی و هنر 🎧"],
        ["sports", "ورزش و هیجان ⚽"],
        ["movies", "فیلم و سریال 🎬"],
        ["nature", "طبیعت‌گردی 🌲"],
        ["cafe", "کافه و دورهمی ☕"]
      ]
    },
    {
      category: "type",
      id: "attention",
      title: "چه مدل توجهی بیشتر به دلت می‌شینه؟",
      description: "بالاخره هرکسی یه سلیقه‌ای داره!",
      options: [
        ["words", "تعریف و حرفای قشنگ"],
        ["time", "وقت گذاشتن"],
        ["gifts", "هدیه‌های کوچولو"],
        ["help", "کمک و حمایت"],
        ["messages", "پیام‌های بامزه"],
        ["details", "یادش موندن جزئیات"]
      ]
    },
    {
      category: "type",
      id: "qualities",
      title: "دختر ایده‌آلت چه ویژگی‌هایی داشته باشه؟",
      description: "آخرین سؤال تایپ؛ بترکون! 🔥",
      options: [
        ["smart", "باهوش و اهل گفتگو"],
        ["creative", "خلاق و ایده‌پرداز"],
        ["adventurous", "ماجراجو"],
        ["trustworthy", "صبور و قابل اعتماد"],
        ["social", "خوش‌صحبت و اجتماعی"],
        ["ambitious", "هدفمند و پرتلاش"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag1",
      title: "کدوم رفتارش سریع می‌فرستتش تو لیست قرمز؟ 🚩",
      description: "اینجا تعارف نداریم!",
      options: [
        ["lying", "دروغ گفتن"],
        ["controlling", "کنترل‌گری"],
        ["disrespect", "بی‌احترامی"],
        ["broken_promises", "بدقولی همیشگی"],
        ["neglect", "بی‌توجهی عمدی"],
        ["boundaries", "نادیده گرفتن حد و مرز"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag2",
      title: "کدوم رفتارش بیشتر رو مخت می‌ره؟",
      description: "خط قرمزاتو مشخص کن!",
      options: [
        ["entitled", "همیشه طلبکاره"],
        ["irresponsible", "مسئولیت‌پذیر نیست"],
        ["comparing", "مقایسه کردن"],
        ["dismissive", "حرف‌هات رو جدی نمی‌گیره"],
        ["judgmental", "زود قضاوت می‌کنه"],
        ["no_accountability", "اشتباهش رو قبول نمی‌کنه"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag3",
      title: "چه چیزی توی رابطه برات غیرقابل قبوله؟",
      description: "احترام و اعتماد شوخی‌بردار نیست!",
      options: [
        ["secrecy", "پنهان‌کاری"],
        ["mocking", "تمسخر احساسات"],
        ["pressure", "فشار آوردن برای کاری"],
        ["promises", "شکستن قول‌ها"],
        ["manipulation", "بازی دادن دیگران"],
        ["consent", "نادیده گرفتن رضایتت"]
      ]
    },
    {
      category: "redFlag",
      id: "redflag4",
      title: "آخرین تیر خلاص به لیست قرمزت چیه؟ 🚩",
      description: "با کدوم رفتار کنار نمیای؟",
      options: [
        ["no_apology", "عذرخواهی نمی‌کنه"],
        ["blaming", "همیشه دیگران رو مقصر می‌دونه"],
        ["privacy", "حریم خصوصی رو رعایت نمی‌کنه"],
        ["anger", "با عصبانیت برخورد می‌کنه"],
        ["words_actions", "حرف و عملش یکی نیست"],
        ["choices", "برای انتخاب‌هات احترام قائل نیست"]
      ]
    }
  ]
};

// ==============================
// متغیرهای اصلی
// ==============================

let questions = [];
let answers = [];
let currentQuestion = 0;
let isSaving = false;
let currentGender = null;
let currentUser = null;

const questionNumber = document.getElementById("questionNumber");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const questionCategory = document.getElementById("questionCategory");
const questionTitle = document.getElementById("questionTitle");
const questionDescription = document.getElementById("questionDescription");
const optionsContainer = document.getElementById("optionsContainer");
const backButton = document.getElementById("backButton");
const nextButton = document.getElementById("nextButton");

// ==============================
// سیستم Popup
// ==============================

const popupOverlay = document.createElement("div");
popupOverlay.className = "quiz-popup-overlay";
popupOverlay.setAttribute("aria-hidden", "true");

const popup = document.createElement("div");
popup.className = "quiz-popup";
popup.setAttribute("role", "status");
popup.setAttribute("aria-live", "polite");

const popupEmoji = document.createElement("div");
popupEmoji.className = "quiz-popup-emoji";

const popupTitle = document.createElement("div");
popupTitle.className = "quiz-popup-title";

const popupMessage = document.createElement("div");
popupMessage.className = "quiz-popup-message";

popup.append(
  popupEmoji,
  popupTitle,
  popupMessage
);

popupOverlay.appendChild(popup);
document.body.appendChild(popupOverlay);

let popupTimer = null;

function showQuizPopup(emoji, title, message) {
  clearTimeout(popupTimer);

  popupEmoji.textContent = emoji;
  popupTitle.textContent = title;
  popupMessage.textContent = message;

  popupOverlay.classList.add("show");
  popupOverlay.setAttribute("aria-hidden", "false");

  popupTimer = setTimeout(() => {
    popupOverlay.classList.remove("show");
    popupOverlay.setAttribute("aria-hidden", "true");
  }, 2000);
}

// ==============================
// پیام مخصوص هر انتخاب
// ==============================

function getOptionReaction(question, id, label) {
  const reactions = {
    sporty: [
      "👟",
      "پرانرژی!",
      "به نظر میاد استایل اسپرت رو می‌پسندی!"
    ],

    old_money: [
      "🕶️",
      "شیک‌پسند!",
      "سادگی و کلاسیک بودن برات جذابه."
    ],

    streetwear: [
      "🧢",
      "خاص‌پسند!",
      "استایل خیابونی انتخاب جالبیه!"
    ],

    dark: [
      "🖤",
      "مرموز و متفاوت!",
      "مشکی همیشه طرفدارهای خودش رو داره!"
    ],

    formal: [
      "✨",
      "رسمی و مرتب!",
      "مرتب بودن برات اهمیت داره."
    ],

    artistic: [
      "🎨",
      "هنردوست!",
      "سلیقه متفاوتی داری!"
    ],

    funny: [
      "😂",
      "اهل خنده!",
      "شوخ‌طبعی برات جذابه."
    ],

    calm: [
      "🌿",
      "آرامش‌طلب!",
      "آرامش و منطق رو می‌پسندی."
    ],

    energetic: [
      "⚡",
      "پر انرژی!",
      "انرژی مثبت رو دوست داری!"
    ],

    kind: [
      "💛",
      "مهربونی مهمه!",
      "خوش‌برخورد بودن برات ارزشمنده."
    ],

    confident: [
      "🔥",
      "اعتمادبه‌نفس!",
      "استقلال و اعتمادبه‌نفس برات جذابه."
    ],

    mysterious: [
      "🌙",
      "مرموزپسند!",
      "شخصیت‌های کم‌حرف و متفاوت توجهت رو جلب می‌کنن."
    ],

    gaming: [
      "🎮",
      "گیم‌باز!",
      "تکنولوژی و بازی برات جذابه."
    ],

    art: [
      "🎧",
      "هنردوست!",
      "موسیقی و هنر انتخابت بود!"
    ],

    sports: [
      "⚽",
      "ورزش‌دوست!",
      "هیجان و فعالیت رو می‌پسندی!"
    ],

    movies: [
      "🎬",
      "سینمادوست!",
      "فیلم و سریال همیشه جذابه!"
    ],

    nature: [
      "🌲",
      "طبیعت‌گرد!",
      "هوای آزاد و طبیعت رو دوست داری!"
    ],

    cafe: [
      "☕",
      "کافه‌پسند!",
      "دورهمی و فضای دنج رو می‌پسندی!"
    ],

    lying: [
      "🚩",
      "خط قرمز مشخص شد!",
      "صداقت برات اهمیت زیادی داره."
    ],

    controlling: [
      "⛔",
      "مرز مهمه!",
      "استقلال و آزادی انتخاب برات ارزشمنده."
    ],

    disrespect: [
      "🛑",
      "احترام اولویته!",
      "بی‌احترامی رو نمی‌پسندی."
    ],

    boundaries: [
      "🔒",
      "حریم شخصی!",
      "به حد و مرزها اهمیت می‌دی."
    ],

    broken_promises: [
      "🚩",
      "قول مهمه!",
      "پایبندی به قول‌ها برات ارزشمنده."
    ],

    neglect: [
      "⚠️",
      "بی‌توجهی نه!",
      "توجه و احترام متقابل برات مهمه."
    ],

    pressure: [
      "🛑",
      "انتخاب با خودته!",
      "هیچ‌کس نباید برای انتخاب‌هات بهت فشار بیاره."
    ],

    consent: [
      "🔐",
      "رضایت مهمه!",
      "احترام به رضایت و انتخاب افراد ضروریه."
    ],

    privacy: [
      "🔒",
      "حریم خصوصی!",
      "حریم شخصی باید محترم شمرده بشه."
    ],

    smart: [
      "🧠",
      "باهوش‌پسند!",
      "گفتگوی خوب و ذهن خلاق برات جذابه."
    ],

    creative: [
      "💡",
      "ایده‌پرداز!",
      "خلاقیت رو دوست داری."
    ],

    adventurous: [
      "🧭",
      "ماجراجو!",
      "تجربه‌های تازه برات جذابه."
    ],

    trustworthy: [
      "🤝",
      "اعتماد مهمه!",
      "قابل اعتماد بودن رو ارزشمند می‌دونی."
    ],

    social: [
      "🎉",
      "اجتماعی!",
      "خوش‌صحبتی و ارتباط خوب رو می‌پسندی."
    ],

    ambitious: [
      "🚀",
      "هدفمند!",
      "تلاش و پیشرفت برات اهمیت داره."
    ],

    cafe: [
      "☕",
      "کافه‌پسند!",
      "فضای دنج و دورهمی رو دوست داری."
    ]
  };

  if (question.category === "redFlag") {
    return reactions[id] || [
      "🚩",
      "خط قرمز ثبت شد!",
      `این مورد برات قابل قبول نیست: ${label}`
    ];
  }

  return reactions[id] || [
    "✨",
    "انتخاب جالبی بود!",
    `${label} به انتخاب‌هات اضافه شد.`
  ];
}

// ==============================
// احراز هویت
// ==============================

function waitForAuth() {
  return new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      user => {
        unsubscribe();
        resolve(user);
      },
      reject
    );
  });
}

// ==============================
// نمایش خطا
// ==============================

function showError(error) {
  questionCategory.textContent = "RED BLACK";

  questionTitle.textContent = "یه مشکلی پیش اومده!";

  questionDescription.textContent =
    error?.message || "خطای نامشخصی رخ داده است.";

  optionsContainer.replaceChildren();

  backButton.style.display = "none";
  nextButton.style.display = "none";
}

// ==============================
// نمایش سؤال
// ==============================

function renderQuestion() {
  const question = questions[currentQuestion];

  if (!question) return;

  const progress = Math.round(
    ((currentQuestion + 1) / questions.length) * 100
  );

  questionNumber.textContent =
    `سؤال ${currentQuestion + 1} از ${questions.length}`;

  progressPercent.textContent = `${progress}٪`;

  progressFill.style.width = `${progress}%`;

  questionCategory.textContent =
    question.category === "type"
      ? "❤️ MY TYPE"
      : "🚩 MY RED FLAGS";

  questionTitle.textContent = question.title;

  questionDescription.textContent = question.description;

  optionsContainer.replaceChildren();

  question.options.forEach(([id, label]) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "option-card";
    button.textContent = label;

    if (
      answers[currentQuestion].some(item => item.id === id)
    ) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => {
      toggleOption(id, label);
    });

    optionsContainer.appendChild(button);
  });

  backButton.disabled = currentQuestion === 0;

  nextButton.disabled = isSaving;

  nextButton.textContent =
    currentQuestion === questions.length - 1
      ? "مشاهده نتیجه ❤️"
      : "بزن بریم بعدی ←";
}

// ==============================
// انتخاب و حذف گزینه
// ==============================

function toggleOption(id, label) {
  const selected = answers[currentQuestion];

  const existingIndex = selected.findIndex(
    item => item.id === id
  );

  if (existingIndex >= 0) {
    selected.splice(existingIndex, 1);

    showQuizPopup(
      "↩️",
      "انتخاب برداشته شد!",
      "این گزینه از انتخاب‌هات حذف شد."
    );

  } else {
    selected.push({ id, label });

    const question = questions[currentQuestion];

    const reaction = getOptionReaction(
      question,
      id,
      label
    );

    showQuizPopup(...reaction);
  }

  renderQuestion();
}

// ==============================
// دکمه سؤال بعدی
// ==============================

nextButton.addEventListener("click", async () => {
  if (isSaving || !questions.length) return;

  if (currentQuestion < questions.length - 1) {
    currentQuestion++;
    renderQuestion();
  } else {
    await savePreferences();
  }
});

// ==============================
// دکمه سؤال قبلی
// ==============================

backButton.addEventListener("click", () => {
  if (currentQuestion > 0 && !isSaving) {
    currentQuestion--;
    renderQuestion();
  }
});

// ==============================
// شروع آزمون
// ==============================

async function initializeQuiz() {
  try {
    currentUser = await waitForAuth();

    if (!currentUser) {
      throw new Error(
        "برای شرکت در آزمون ابتدا وارد حساب کاربری شو."
      );
    }

    const userSnapshot = await getDoc(
      doc(db, "users", currentUser.uid)
    );

    if (!userSnapshot.exists()) {
      throw new Error("اطلاعات حساب کاربری پیدا نشد.");
    }

    currentGender = userSnapshot.data().gender;

    if (!questionSets[currentGender]) {
      throw new Error("جنسیت حساب کاربری معتبر نیست.");
    }

    questions = questionSets[currentGender];

    answers = questions.map(() => []);

    renderQuestion();

  } catch (error) {
    console.error("Initialize quiz error:", error);
    showError(error);
  }
}

// ==============================
// ذخیره اطلاعات
// ==============================

async function savePreferences() {
  if (isSaving) return;

  try {
    currentUser = auth.currentUser || await waitForAuth();

    if (!currentUser) {
      throw new Error("ابتدا وارد حساب کاربری شو.");
    }

    isSaving = true;

    nextButton.disabled = true;
    backButton.disabled = true;

    nextButton.textContent = "در حال ذخیره...";

    const myType = [];
    const myRedFlags = [];

    const typeDetails = [];
    const redFlagDetails = [];

    questions.forEach((question, index) => {
      answers[index].forEach(answer => {
        const item = {
          questionId: question.id,
          optionId: answer.id,
          label: answer.label
        };

        if (question.category === "type") {
          myType.push(answer.label);
          typeDetails.push(item);
        } else {
          myRedFlags.push(answer.label);
          redFlagDetails.push(item);
        }
      });
    });

    const idToken = await currentUser.getIdToken();

    const response = await fetch("/api/preferences", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`
      },

      body: JSON.stringify({
        myType,
        myRedFlags,

        preferenceDetails: {
          gender: currentGender,
          type: typeDetails,
          redFlags: redFlagDetails
        }
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "ذخیره اطلاعات ناموفق بود."
      );
    }

    showResult(myType, myRedFlags);

  } catch (error) {
    console.error("Save preferences error:", error);

    questionDescription.textContent =
      error.message || "ذخیره اطلاعات انجام نشد. دوباره تلاش کن.";

    nextButton.textContent = "تلاش مجدد 🔄";

  } finally {
    isSaving = false;

    if (nextButton.style.display !== "none") {
      nextButton.disabled = false;
    }

    if (backButton.style.display !== "none") {
      backButton.disabled = currentQuestion === 0;
    }
  }
}

// ==============================
// نمایش نتیجه نهایی
// ==============================

function showResult(typeAnswers, redFlagAnswers) {
  questionCategory.textContent = "❤️ YOUR RED BLACK PROFILE";

  questionTitle.textContent = "سلیقه‌ات با موفقیت ذخیره شد!";

  questionDescription.textContent =
    "حالا پروفایلت آماده‌ست 😎";

  optionsContainer.replaceChildren();

  const typeSection = document.createElement("div");
  typeSection.className = "result-section";

  const typeTitle = document.createElement("h3");
  typeTitle.textContent = "❤️ My Type";

  const typeText = document.createElement("p");

  typeText.textContent = typeAnswers.length
    ? typeAnswers.join("، ")
    : "هنوز انتخابی نکردی";

  typeSection.append(typeTitle, typeText);

  const redSection = document.createElement("div");
  redSection.className = "result-section";

  const redTitle = document.createElement("h3");
  redTitle.textContent = "🚩 My Red Flags";

  const redText = document.createElement("p");

  redText.textContent = redFlagAnswers.length
    ? redFlagAnswers.join("، ")
    : "هنوز انتخابی نکردی";

  redSection.append(redTitle, redText);

  const profileButton = document.createElement("button");

  profileButton.type = "button";
  profileButton.className = "option-card";

  profileButton.textContent =
    "ساخت پروفایل شخصی من ←";

  profileButton.addEventListener("click", () => {
    window.location.href = "profile.html";
  });

  optionsContainer.append(
    typeSection,
    redSection,
    profileButton
  );

  questionNumber.textContent = "کوییز تموم شد!";

  progressPercent.textContent = "۱۰۰٪";

  progressFill.style.width = "100%";

  backButton.style.display = "none";
  nextButton.style.display = "none";

  showQuizPopup(
    "🎉",
    "تبریک!",
    "پروفایلت با موفقیت ذخیره شد."
  );
}

// ==============================
// اجرای برنامه
// ==============================

initializeQuiz();
