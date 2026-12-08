import { getCurrentUser } from "./auth-client.js";

// ==============================
// مجموعه سؤال‌ها
// ==============================

const q = (category, id, title, description, options) => ({
  category,
  id,
  title,
  description,
  options
});

const questionSets = {
  female: [
    q("type", "style", "آقاییت قراره با چه تیپی بیاد سر قرار؟", "ببینیم کدوم استایل بیشتر به دلت می‌شینه 😏", [
      ["sporty", "اسپرت و خفن 👟"],
      ["old_money", "Old Money 🕶️"],
      ["streetwear", "لش و خیابونی 🧢"],
      ["dark", "مشکی‌پوش و مرموز 🖤"],
      ["formal", "رسمی و شیک 🤵"],
      ["artistic", "هنری و خاص 🎨"]
    ]),
    q("type", "hair", "کراشت موهاشو چه مدلی بزنه؟", "انتخاب با توئه، سخت نگیر 😂", [
      ["curly", "فر و حالت‌دار"],
      ["short", "کوتاه و مرتب"],
      ["long", "بلند و خاص"],
      ["fade", "فید و مدل‌دار"],
      ["natural", "ساده و طبیعی"],
      ["any", "هر مدلی که بهش بیاد"]
    ]),
    q("type", "personality", "آقای جذاب قصه‌مون چه اخلاقی داشته باشه؟", "شخصیتش از همه‌چی مهم‌تره ❤️", [
      ["funny", "شوخ و بامزه"],
      ["calm", "آروم و منطقی"],
      ["energetic", "پر انرژی و پایه"],
      ["kind", "مهربون و خوش‌برخورد"],
      ["confident", "مستقل و بااعتمادبه‌نفس"],
      ["mysterious", "مرموز و کم‌حرف"]
    ]),
    q("type", "date", "قرار باشه دلتو ببره، کجا ببرتت؟", "اولین قرار رؤیاییت کجاست؟", [
      ["cafe", "کافه دنج ☕"],
      ["drive", "دور دور 🚗"],
      ["amusement", "شهربازی 🎡"],
      ["restaurant", "رستوران 🍽️"],
      ["walk", "پیاده‌روی و گپ 🌙"],
      ["travel", "یه سفر هیجان‌انگیز ✈️"]
    ]),
    q("type", "behavior", "کدوم حرکت آقاییت قند تو دلت آب می‌کنه؟", "اینجا سلیقه واقعیت رو رو کن!", [
      ["remembers", "جزئیات رو یادش بمونه"],
      ["humor", "همیشه پایه خنده باشه"],
      ["honest", "با‌هات صادق باشه"],
      ["attentive", "بهت توجه کنه"],
      ["supportive", "حمایتت کنه"],
      ["surprise", "سورپرایزت کنه"]
    ]),
    q("type", "hobbies", "آقاییت بیشتر اهل چه تفریحیه؟", "هم‌فاز بودن خیلی مهمه!", [
      ["gaming", "گیم و تکنولوژی 🎮"],
      ["art", "موسیقی و هنر 🎧"],
      ["sports", "ورزش و هیجان ⚽"],
      ["movies", "فیلم و سریال 🎬"],
      ["nature", "طبیعت‌گردی 🌲"],
      ["cafe", "کافه و دورهمی ☕"]
    ]),
    q("type", "attention", "کدوم مدل توجه بیشتر به دلت می‌شینه؟", "هرکسی یه زبان محبت داره!", [
      ["words", "حرف‌های قشنگ"],
      ["time", "وقت گذاشتن"],
      ["gifts", "هدیه‌های کوچیک"],
      ["help", "کمک و حمایت"],
      ["messages", "پیام‌های بامزه"],
      ["details", "به‌خاطر سپردن جزئیات"]
    ]),
    q("type", "qualities", "جناب خاص چه ویژگی‌ای داشته باشه؟", "آخرین انتخاب از بخش تایپ!", [
      ["smart", "باهوش و اهل گفتگو"],
      ["creative", "خلاق و ایده‌پرداز"],
      ["adventurous", "ماجراجو"],
      ["trustworthy", "صبور و قابل اعتماد"],
      ["social", "خوش‌صحبت و اجتماعی"],
      ["ambitious", "هدفمند و پرتلاش"]
    ]),
    q("redFlag", "redflag1", "کدوم حرکت آقاییت سریع می‌فرستتش تو لیست قرمز؟ 🚩", "اینا رو اصلاً نمی‌پسندی؟", [
      ["lying", "دروغ گفتن"],
      ["controlling", "کنترل‌گری"],
      ["disrespect", "بی‌احترامی"],
      ["broken_promises", "بدقولی همیشگی"],
      ["neglect", "بی‌توجهی عمدی"],
      ["boundaries", "نادیده گرفتن حد و مرز"]
    ]),
    q("redFlag", "redflag2", "کدوم رفتار جناب دردسرساز رو مخته؟", "اینجا خط قرمزاتو مشخص کن!", [
      ["entitled", "همیشه طلبکاره"],
      ["irresponsible", "مسئولیت‌پذیر نیست"],
      ["comparing", "همیشه مقایسه می‌کنه"],
      ["dismissive", "حرف‌هات رو جدی نمی‌گیره"],
      ["judgmental", "زود قضاوت می‌کنه"],
      ["no_accountability", "اشتباهش رو قبول نمی‌کنه"]
    ]),
    q("redFlag", "redflag3", "چه چیزی برات غیرقابل قبوله؟", "احترام و اعتماد شوخی‌بردار نیست!", [
      ["secrecy", "پنهان‌کاری"],
      ["mocking", "تمسخر احساسات"],
      ["pressure", "فشار آوردن برای کاری"],
      ["promises", "شکستن قول‌ها"],
      ["manipulation", "بازی دادن دیگران"],
      ["consent", "نادیده گرفتن رضایتت"]
    ]),
    q("redFlag", "redflag4", "آخرین تیر خلاص به آقای دردسرساز چیه؟ 🚩", "بگو با کدوم رفتار کنار نمیای!", [
      ["no_apology", "عذرخواهی نمی‌کنه"],
      ["blaming", "همیشه دیگران رو مقصر می‌دونه"],
      ["privacy", "حریم خصوصی رو رعایت نمی‌کنه"],
      ["anger", "با عصبانیت برخورد می‌کنه"],
      ["words_actions", "حرف و عملش یکی نیست"],
      ["choices", "برای انتخاب‌هات احترام قائل نیست"]
    ])
  ],

  male: [
    q("type", "style", "دوست داری دافت چی تن کنه؟ 😏", "ببینیم کدوم استایل بیشتر به چشمت میاد!", [
      ["sporty", "اسپرت و راحت 👟"],
      ["old_money", "Old Money و شیک 🕶️"],
      ["streetwear", "لش و خیابونی 🧢"],
      ["minimal", "مینیمال و ساده 🤍"],
      ["formal", "رسمی و مرتب ✨"],
      ["artistic", "هنری و متفاوت 🎨"]
    ]),
    q("type", "hair", "موهاشو چه مدلی بزنه که بگی وااای؟", "اینجا سلیقه‌تو رو کن 😂", [
      ["curly", "فر و حالت‌دار"],
      ["long", "بلند و خاص"],
      ["short", "کوتاه و مرتب"],
      ["ponytail", "بسته و جمع‌شده"],
      ["natural", "ساده و طبیعی"],
      ["any", "هر مدلی که بهش بیاد"]
    ]),
    q("type", "personality", "دختر موردعلاقه‌ت چه وایبی داشته باشه؟", "آروم، شیطون یا یه ترکیب جذاب؟ 😎", [
      ["funny", "شوخ و بامزه"],
      ["calm", "آروم و منطقی"],
      ["energetic", "پر انرژی و پایه"],
      ["kind", "مهربون و خوش‌برخورد"],
      ["confident", "مستقل و بااعتمادبه‌نفس"],
      ["mysterious", "مرموز و کم‌حرف"]
    ]),
    q("type", "date", "اگه بخوای یه قرار باحال بچینی، کجا می‌برین؟", "انتخاب کن ببینیم چه پلنی داری!", [
      ["cafe", "کافه دنج ☕"],
      ["drive", "دور دور 🚗"],
      ["amusement", "شهربازی 🎡"],
      ["restaurant", "رستوران 🍽️"],
      ["walk", "پیاده‌روی و گپ 🌙"],
      ["travel", "یه سفر هیجان‌انگیز ✈️"]
    ]),
    q("type", "behavior", "کدوم حرکتش بیشتر به دلت می‌شینه؟", "این سؤال یه کم مهمه‌ها!", [
      ["remembers", "جزئیات رو یادش بمونه"],
      ["humor", "پایه خنده و شوخی باشه"],
      ["honest", "صادق و روراست باشه"],
      ["attentive", "حواسش بهت باشه"],
      ["supportive", "هواتو داشته باشه"],
      ["surprise", "اهل سورپرایز باشه"]
    ]),
    q("type", "hobbies", "دوست داری بیشتر اهل چه تفریحی باشه؟", "ببینیم هم‌فازین یا نه!", [
      ["gaming", "گیم و تکنولوژی 🎮"],
      ["art", "موسیقی و هنر 🎧"],
      ["sports", "ورزش و هیجان ⚽"],
      ["movies", "فیلم و سریال 🎬"],
      ["nature", "طبیعت‌گردی 🌲"],
      ["cafe", "کافه و دورهمی ☕"]
    ]),
    q("type", "attention", "چه مدل توجهی بیشتر به دلت می‌شینه؟", "بالاخره هرکسی یه سلیقه‌ای داره!", [
      ["words", "تعریف و حرفای قشنگ"],
      ["time", "وقت گذاشتن"],
      ["gifts", "هدیه‌های کوچولو"],
      ["help", "کمک و حمایت"],
      ["messages", "پیام‌های بامزه"],
      ["details", "یادش موندن جزئیات"]
    ]),
    q("type", "qualities", "دختر ایده‌آلت چه ویژگی‌هایی داشته باشه؟", "آخرین سؤال تایپ؛ بترکون! 🔥", [
      ["smart", "باهوش و اهل گفتگو"],
      ["creative", "خلاق و ایده‌پرداز"],
      ["adventurous", "ماجراجو"],
      ["trustworthy", "صبور و قابل اعتماد"],
      ["social", "خوش‌صحبت و اجتماعی"],
      ["ambitious", "هدفمند و پرتلاش"]
    ]),
    q("redFlag", "redflag1", "کدوم رفتارش سریع می‌فرستتش تو لیست قرمز؟ 🚩", "اینجا تعارف نداریم!", [
      ["lying", "دروغ گفتن"],
      ["controlling", "کنترل‌گری"],
      ["disrespect", "بی‌احترامی"],
      ["broken_promises", "بدقولی همیشگی"],
      ["neglect", "بی‌توجهی عمدی"],
      ["boundaries", "نادیده گرفتن حد و مرز"]
    ]),
    q("redFlag", "redflag2", "کدوم رفتارش بیشتر رو مخت می‌ره؟", "خط قرمزاتو مشخص کن!", [
      ["entitled", "همیشه طلبکاره"],
      ["irresponsible", "مسئولیت‌پذیر نیست"],
      ["comparing", "مقایسه کردن"],
      ["dismissive", "حرف‌هات رو جدی نمی‌گیره"],
      ["judgmental", "زود قضاوت می‌کنه"],
      ["no_accountability", "اشتباهش رو قبول نمی‌کنه"]
    ]),
    q("redFlag", "redflag3", "چه چیزی توی رابطه برات غیرقابل قبوله؟", "احترام و اعتماد شوخی‌بردار نیست!", [
      ["secrecy", "پنهان‌کاری"],
      ["mocking", "تمسخر احساسات"],
      ["pressure", "فشار آوردن برای کاری"],
      ["promises", "شکستن قول‌ها"],
      ["manipulation", "بازی دادن دیگران"],
      ["consent", "نادیده گرفتن رضایتت"]
    ]),
    q("redFlag", "redflag4", "آخرین تیر خلاص به لیست قرمزت چیه؟ 🚩", "با کدوم رفتار کنار نمیای؟", [
      ["no_apology", "عذرخواهی نمی‌کنه"],
      ["blaming", "همیشه دیگران رو مقصر می‌دونه"],
      ["privacy", "حریم خصوصی رو رعایت نمی‌کنه"],
      ["anger", "با عصبانیت برخورد می‌کنه"],
      ["words_actions", "حرف و عملش یکی نیست"],
      ["choices", "برای انتخاب‌هات احترام قائل نیست"]
    ])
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

// اعداد فارسی
const fa = value => Number(value).toLocaleString("fa-IR");

// ==============================
// پیشرفت آزمون و دیوار ثبت‌نام
// ==============================

const PROGRESS_KEY = "redBlackQuizProgress";
const RETURN_KEY = "redBlackRegistrationReturn";

// بعد از سؤال ۴، ثبت‌نام لازمه (اولین سؤال قفل‌شده، سؤال پنجمه)
const REGISTRATION_GATE = 4;

function persistProgress(index = currentQuestion) {
  if (!currentGender || !questions.length) return;

  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({
        gender: currentGender,
        currentQuestion: index,
        answers
      })
    );
  } catch (error) {
    console.warn("ذخیره‌ی پیشرفت روی دستگاه انجام نشد:", error);
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch (error) {
    console.warn(error);
  }
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY));

    if (
      !saved ||
      !Object.prototype.hasOwnProperty.call(questionSets, saved.gender)
    ) {
      return null;
    }

    const set = questionSets[saved.gender];

    const valid =
      Array.isArray(saved.answers) &&
      saved.answers.length === set.length &&
      Number.isInteger(saved.currentQuestion) &&
      saved.currentQuestion >= 0 &&
      saved.currentQuestion < set.length &&
      saved.answers.every(
        list =>
          Array.isArray(list) &&
          list.every(
            item =>
              item &&
              typeof item.id === "string" &&
              typeof item.label === "string"
          )
      );

    return valid ? saved : null;
  } catch (error) {
    return null;
  }
}

function goToRegistration(nextIndex) {
  // قفل دکمه‌ها تا انتقال به صفحه ثبت‌نام
  isSaving = true;
  nextButton.disabled = true;
  backButton.disabled = true;

  // بعد از ثبت‌نام، آزمون از سؤال بعدی ادامه پیدا می‌کنه
  persistProgress(nextIndex);

  try {
    sessionStorage.setItem(RETURN_KEY, "preferences.html");
  } catch (error) {
    console.warn(error);
  }

  showQuizPopup(
    "🔒",
    "یه قدم مونده!",
    "برای ادامه‌ی آزمون باید ثبت‌نام کنی. بعدش مستقیم برمی‌گردی همین‌جا.",
    2200
  );

  setTimeout(() => {
    window.location.href = "./index.html";
  }, 1800);
}

// ==============================
// خوشامدگویی (اولین چیزی که مهمان می‌بینه)
// ==============================

const WELCOME_KEY = "redBlackWelcomeSeen";

function hasSeenWelcome() {
  try {
    return sessionStorage.getItem(WELCOME_KEY) === "1";
  } catch (error) {
    return false;
  }
}

function showWelcome() {
  questionCategory.textContent = "RED BLACK 💘";
  questionTitle.textContent = "خوش اومدی! 👋";
  questionDescription.textContent =
    "اینجا جاییه که می‌تونی وارد یه رابطه‌ی واقعی بشی؛ نه فقط یه عکس و یه لایک. اول سلیقه‌ات رو می‌شناسیم، بعد آدم‌هایی رو نشونت می‌دیم که واقعاً بهت می‌خورن.";

  questionNumber.textContent = "خوشامدگویی";
  progressPercent.textContent = "";
  progressFill.style.width = "0%";

  backButton.style.display = "none";
  nextButton.style.display = "none";

  optionsContainer.replaceChildren();

  [
    ["🧠 آزمون کوتاه سلیقه", "تایپ مورد علاقه‌ات و خط قرمزهات رو مشخص می‌کنی."],
    ["💘 آدم‌های هم‌تایپ", "با درصد شباهت می‌بینی کی بهت نزدیک‌تره."],
    ["🎮 چالش و بازی دونفره", "با سؤال‌های باحال همدیگه رو واقعی‌تر می‌شناسید."]
  ].forEach(([title, text]) => {
    const section = document.createElement("div");
    section.className = "result-section";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = text;

    section.append(heading, paragraph);
    optionsContainer.appendChild(section);
  });

  const note = document.createElement("p");
  note.className = "result-section";
  note.style.fontSize = "12px";
  note.textContent = "این سایت فقط برای ۱۸ سال به بالاست.";
  optionsContainer.appendChild(note);

  const startButton = document.createElement("button");

  startButton.type = "button";
  startButton.className = "option-card";
  startButton.style.gridColumn = "1 / -1";
  startButton.textContent = "بزن بریم ←";

  startButton.addEventListener("click", () => {
    try {
      sessionStorage.setItem(WELCOME_KEY, "1");
    } catch (error) {
      console.warn(error);
    }

    showGenderChooser();
  });

  optionsContainer.appendChild(startButton);
}

// انتخاب جنسیت برای کاربر مهمان (تا سؤال‌ها مشخص بشن)
function startAs(gender) {
  currentGender = gender;
  questions = questionSets[gender];
  answers = questions.map(() => []);
  currentQuestion = 0;

  persistProgress();
  renderQuestion();
}

function showGenderChooser() {
  questionCategory.textContent = "RED BLACK";
  questionTitle.textContent = "اول بگو تو کی هستی؟";
  questionDescription.textContent = "سؤال‌ها بر اساس انتخابت تنظیم می‌شن.";
  questionNumber.textContent = "شروع آزمون";
  progressPercent.textContent = `${fa(0)}٪`;
  progressFill.style.width = "0%";

  backButton.style.display = "none";
  nextButton.style.display = "none";

  optionsContainer.replaceChildren();

  [
    ["female", "دختر"],
    ["male", "پسر"]
  ].forEach(([value, label]) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "option-card";
    button.textContent = label;

    button.addEventListener("click", () => startAs(value));

    optionsContainer.appendChild(button);
  });
}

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

popup.append(popupEmoji, popupTitle, popupMessage);
popupOverlay.appendChild(popup);
document.body.appendChild(popupOverlay);

let popupTimer = null;

function hideQuizPopup() {
  clearTimeout(popupTimer);
  popupOverlay.classList.remove("show");
  popupOverlay.setAttribute("aria-hidden", "true");
}

// با لمس پس‌زمینه، پیام بسته می‌شه تا جلوی انتخاب بعدی رو نگیره
popupOverlay.addEventListener("click", hideQuizPopup);

function showQuizPopup(emoji, title, message, duration = 1400) {
  clearTimeout(popupTimer);

  popupEmoji.textContent = emoji;
  popupTitle.textContent = title;
  popupMessage.textContent = message;

  popupOverlay.classList.add("show");
  popupOverlay.setAttribute("aria-hidden", "false");

  popupTimer = setTimeout(hideQuizPopup, duration);
}

// ==============================
// پیام مخصوص هر انتخاب
// ==============================

const reactions = {
  sporty: ["👟", "پرانرژی!", "به نظر میاد استایل اسپرت رو می‌پسندی!"],
  old_money: ["🕶️", "شیک‌پسند!", "سادگی و کلاسیک بودن برات جذابه."],
  streetwear: ["🧢", "خاص‌پسند!", "استایل خیابونی انتخاب جالبیه!"],
  dark: ["🖤", "مرموز و متفاوت!", "مشکی همیشه طرفدارهای خودش رو داره!"],
  formal: ["✨", "رسمی و مرتب!", "مرتب بودن برات اهمیت داره."],
  artistic: ["🎨", "هنردوست!", "سلیقه متفاوتی داری!"],
  funny: ["😂", "اهل خنده!", "شوخ‌طبعی برات جذابه."],
  calm: ["🌿", "آرامش‌طلب!", "آرامش و منطق رو می‌پسندی."],
  energetic: ["⚡", "پر انرژی!", "انرژی مثبت رو دوست داری!"],
  kind: ["💛", "مهربونی مهمه!", "خوش‌برخورد بودن برات ارزشمنده."],
  confident: ["🔥", "اعتمادبه‌نفس!", "استقلال و اعتمادبه‌نفس برات جذابه."],
  mysterious: ["🌙", "مرموزپسند!", "شخصیت‌های کم‌حرف و متفاوت توجهت رو جلب می‌کنن."],
  gaming: ["🎮", "گیم‌باز!", "تکنولوژی و بازی برات جذابه."],
  art: ["🎧", "هنردوست!", "موسیقی و هنر انتخابت بود!"],
  sports: ["⚽", "ورزش‌دوست!", "هیجان و فعالیت رو می‌پسندی!"],
  movies: ["🎬", "سینمادوست!", "فیلم و سریال همیشه جذابه!"],
  nature: ["🌲", "طبیعت‌گرد!", "هوای آزاد و طبیعت رو دوست داری!"],
  cafe: ["☕", "کافه‌پسند!", "دورهمی و فضای دنج رو می‌پسندی!"],
  lying: ["🚩", "خط قرمز مشخص شد!", "صداقت برات اهمیت زیادی داره."],
  controlling: ["⛔", "مرز مهمه!", "استقلال و آزادی انتخاب برات ارزشمنده."],
  disrespect: ["🛑", "احترام اولویته!", "بی‌احترامی رو نمی‌پسندی."],
  boundaries: ["🔒", "حریم شخصی!", "به حد و مرزها اهمیت می‌دی."],
  broken_promises: ["🚩", "قول مهمه!", "پایبندی به قول‌ها برات ارزشمنده."],
  neglect: ["⚠️", "بی‌توجهی نه!", "توجه و احترام متقابل برات مهمه."],
  pressure: ["🛑", "انتخاب با خودته!", "هیچ‌کس نباید برای انتخاب‌هات بهت فشار بیاره."],
  consent: ["🔐", "رضایت مهمه!", "احترام به رضایت و انتخاب افراد ضروریه."],
  privacy: ["🔒", "حریم خصوصی!", "حریم شخصی باید محترم شمرده بشه."],
  smart: ["🧠", "باهوش‌پسند!", "گفتگوی خوب و ذهن خلاق برات جذابه."],
  creative: ["💡", "ایده‌پرداز!", "خلاقیت رو دوست داری."],
  adventurous: ["🧭", "ماجراجو!", "تجربه‌های تازه برات جذابه."],
  trustworthy: ["🤝", "اعتماد مهمه!", "قابل اعتماد بودن رو ارزشمند می‌دونی."],
  social: ["🎉", "اجتماعی!", "خوش‌صحبتی و ارتباط خوب رو می‌پسندی."],
  ambitious: ["🚀", "هدفمند!", "تلاش و پیشرفت برات اهمیت داره."]
};

function getOptionReaction(question, id, label) {
  if (reactions[id]) return reactions[id];

  if (question.category === "redFlag") {
    return [
      "🚩",
      "خط قرمز ثبت شد!",
      `این مورد برات قابل قبول نیست: ${label}`
    ];
  }

  return [
    "✨",
    "انتخاب جالبی بود!",
    `${label} به انتخاب‌هات اضافه شد.`
  ];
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

  // دکمه‌ها ممکنه بعد از صفحه انتخاب جنسیت مخفی شده باشن
  backButton.style.display = "";
  nextButton.style.display = "";

  persistProgress();

  const progress = Math.round(
    ((currentQuestion + 1) / questions.length) * 100
  );

  questionNumber.textContent =
    `سؤال ${fa(currentQuestion + 1)} از ${fa(questions.length)}`;

  progressPercent.textContent = `${fa(progress)}٪`;
  progressFill.style.width = `${progress}%`;

  questionCategory.textContent =
    question.category === "type" ? "❤️ MY TYPE" : "🚩 MY RED FLAGS";

  questionTitle.textContent = question.title;
  questionDescription.textContent = question.description;

  optionsContainer.replaceChildren();

  question.options.forEach(([id, label]) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "option-card";
    button.textContent = label;

    if (answers[currentQuestion].some(item => item.id === id)) {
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
  const existingIndex = selected.findIndex(item => item.id === id);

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

    showQuizPopup(...getOptionReaction(question, id, label));
  }

  renderQuestion();
}

// ==============================
// دکمه سؤال بعدی
// ==============================

nextButton.addEventListener("click", async () => {
  if (isSaving || !questions.length) return;

  if (currentQuestion < questions.length - 1) {
    const nextIndex = currentQuestion + 1;

    // مهمان بعد از سؤال ۴ باید ثبت‌نام کنه
    if (nextIndex >= REGISTRATION_GATE && !currentUser) {
      goToRegistration(nextIndex);
      return;
    }

    currentQuestion = nextIndex;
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
    // کاربر وارد‌شده از روی کوکی نشست (بدون فایربیس سمت مرورگر)
    currentUser = await getCurrentUser();

    const saved = loadProgress();

    // ----- کاربر وارد شده (یا تازه ثبت‌نام کرده) -----
    if (currentUser) {
      try {
        sessionStorage.removeItem(RETURN_KEY);
      } catch (error) {
        console.warn(error);
      }

      currentGender = currentUser.gender;

      if (!Object.prototype.hasOwnProperty.call(questionSets, currentGender)) {
        throw new Error("جنسیت حساب کاربری معتبر نیست.");
      }

      questions = questionSets[currentGender];

      if (saved && saved.gender === currentGender) {
        // ادامه از همون‌جایی که مهمان مونده بود
        answers = saved.answers;
        currentQuestion = saved.currentQuestion;
      } else {
        // جنسیت ثبت‌نام با جنسیت انتخابی قبلی فرق داره؛ از اول شروع می‌شه
        if (saved) clearProgress();

        answers = questions.map(() => []);
        currentQuestion = 0;
      }

      renderQuestion();
      return;
    }

    // ----- کاربر مهمان -----
    if (saved) {
      currentGender = saved.gender;
      questions = questionSets[currentGender];
      answers = saved.answers;

      // مهمان بیشتر از سؤال ۴ جلو نمی‌ره
      currentQuestion = Math.min(
        saved.currentQuestion,
        REGISTRATION_GATE - 1
      );

      renderQuestion();
      return;
    }

    if (hasSeenWelcome()) {
      showGenderChooser();
    } else {
      showWelcome();
    }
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
    currentUser = currentUser || (await getCurrentUser());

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

    const response = await fetch("/api/preferences", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json"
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

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده
    }

    if (response.status === 401) {
      // نشست تموم شده؛ جواب‌ها حفظ می‌شن و بعد از ورود ادامه پیدا می‌کنن
      persistProgress();

      try {
        sessionStorage.setItem(RETURN_KEY, "preferences.html");
      } catch (storageError) {
        console.warn(storageError);
      }

      setTimeout(() => {
        window.location.href = "./login.html";
      }, 2000);

      throw new Error("نشستت تموم شده. دوباره وارد شو؛ جواب‌هات حفظ شدن.");
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "ذخیره اطلاعات ناموفق بود.");
    }

    clearProgress();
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

function buildResultSection(titleText, items) {
  const section = document.createElement("div");
  section.className = "result-section";

  const title = document.createElement("h3");
  title.textContent = titleText;

  const text = document.createElement("p");
  text.textContent = items.length ? items.join("، ") : "هنوز انتخابی نکردی";

  section.append(title, text);

  return section;
}

function showResult(typeAnswers, redFlagAnswers) {
  questionCategory.textContent = "❤️ YOUR RED BLACK PROFILE";
  questionTitle.textContent = "سلیقه‌ات با موفقیت ذخیره شد!";
  questionDescription.textContent = "حالا پروفایلت آماده‌ست 😎";

  optionsContainer.replaceChildren();

  const profileButton = document.createElement("button");

  profileButton.type = "button";
  profileButton.className = "option-card";
  profileButton.textContent = "ساخت پروفایل شخصی من ←";

  profileButton.addEventListener("click", () => {
    window.location.href = "type-users.html";
  });

  optionsContainer.append(
    buildResultSection("❤️ My Type", typeAnswers),
    buildResultSection("🚩 My Red Flags", redFlagAnswers),
    profileButton
  );

  questionNumber.textContent = "کوییز تموم شد!";
  progressPercent.textContent = `${fa(100)}٪`;
  progressFill.style.width = "100%";

  backButton.style.display = "none";
  nextButton.style.display = "none";

  showQuizPopup("🎉", "تبریک!", "پروفایلت با موفقیت ذخیره شد.", 2000);
}

// ==============================
// اجرای برنامه
// ==============================

initializeQuiz();
