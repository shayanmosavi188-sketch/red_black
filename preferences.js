
const questions = [
  {
    category: "type",
    title: "آقاییت قراره با چه تیپی دلتو ببره؟",
    description: "ببینیم کدوم استایل بیشتر به دلت می‌شینه 😏",
    options: ["اسپرت و خفن 👟", "Old Money 🕶️", "لش و خیابونی 🧢", "مشکی‌پوش و مرموز 🖤", "رسمی و شیک 🤵", "هنری و خاص 🎨"]
  },
  {
    category: "type",
    title: "کراشت موهاشو چه مدلی بزنه که ضعف کنی؟",
    description: "انتخاب با توئه، سخت نگیر 😂",
    options: ["فر و حالت‌دار", "کوتاه و مرتب", "بلند و خاص", "فید و مدل‌دار", "ساده و طبیعی", "هر مدلی که بهش بیاد"]
  },
  {
    category: "type",
    title: "آقای جذاب قصه‌مون چه اخلاقی داشته باشه؟",
    description: "شخصیتش از همه‌چی مهم‌تره ❤️",
    options: ["شوخ و بامزه", "آروم و منطقی", "پر انرژی و پایه", "مهربون و رمانتیک", "مستقل و بااعتمادبه‌نفس", "مرموز و کم‌حرف"]
  },
  {
    category: "type",
    title: "قرار باشه دلتو ببره، کجا ببرتت؟",
    description: "اولین قرار رؤیاییت کجاست؟",
    options: ["کافه دنج ☕", "دور دور شبانه 🚗", "شهربازی 🎡", "رستوران شیک 🍽️", "پیاده‌روی و گپ 🌙", "یه سفر یهویی ✈️"]
  },
  {
    category: "type",
    title: "کدوم حرکت آقاییت قند تو دلت آب می‌کنه؟",
    description: "اینجا سلیقه واقعیت رو رو کن!",
    options: ["جزئیات رو یادش بمونه", "همیشه پایه خنده باشه", "با‌هات صادق باشه", "بهت توجه کنه", "حمایتت کنه", "سورپرایزت کنه"]
  },
  {
    category: "type",
    title: "آقاییت بیشتر اهل چه تفریحیه؟",
    description: "هم‌فاز بودن خیلی مهمه!",
    options: ["گیم و تکنولوژی 🎮", "موسیقی و هنر 🎧", "ورزش و هیجان ⚽", "فیلم و سریال 🎬", "طبیعت‌گردی 🌲", "کافه و دورهمی ☕"]
  },
  {
    category: "type",
    title: "کدوم مدل توجه بیشتر به دلت می‌شینه؟",
    description: "هرکسی یه زبان محبت داره!",
    options: ["حرف‌های قشنگ", "وقت گذاشتن", "هدیه‌های کوچیک", "کمک و حمایت", "پیام‌های بامزه", "به‌خاطر سپردن جزئیات"]
  },
  {
    category: "type",
    title: "جناب خاص بیشتر چه ویژگی‌ای داشته باشه؟",
    description: "آخرین انتخاب از بخش تایپ!",
    options: ["باهوش و اهل گفتگو", "خلاق و ایده‌پرداز", "ماجراجو و شجاع", "صبور و قابل اعتماد", "خوش‌صحبت و اجتماعی", "هدفمند و پرتلاش"]
  },
  {
    category: "redFlag",
    title: "کدوم حرکت آقاییت سریع می‌فرستتش تو لیست قرمز؟ 🚩",
    description: "اینا رو اصلاً نمی‌پسندی؟",
    options: ["دروغ گفتن", "کنترل‌گری", "بی‌احترامی", "بدقولی همیشگی", "بی‌توجهی عمدی", "نادیده گرفتن حد و مرز"]
  },
  {
    category: "redFlag",
    title: "کدوم رفتار جناب دردسرساز رو مخته؟",
    description: "اینجا خط قرمزاتو مشخص کن!",
    options: ["همیشه طلبکاره", "مسئولیت‌پذیر نیست", "همیشه مقایسه می‌کنه", "حرف‌هات رو جدی نمی‌گیره", "زود قضاوت می‌کنه", "اشتباهش رو قبول نمی‌کنه"]
  },
  {
    category: "redFlag",
    title: "چه چیزی توی رابطه برات غیرقابل قبوله؟",
    description: "احترام و اعتماد شوخی‌بردار نیست!",
    options: ["پنهان‌کاری", "تمسخر احساسات", "فشار آوردن برای کاری", "شکستن قول‌ها", "بازی دادن دیگران", "نادیده گرفتن رضایتت"]
  },
  {
    category: "redFlag",
    title: "آخرین تیر خلاص به آقای دردسرساز چیه؟ 🚩",
    description: "بگو با کدوم رفتار کنار نمیای!",
    options: ["عذرخواهی نمی‌کنه", "همیشه دیگران رو مقصر می‌دونه", "حریم خصوصی رو رعایت نمی‌کنه", "با عصبانیت برخورد می‌کنه", "حرف و عملش یکی نیست", "برای انتخاب‌هات احترام قائل نیست"]
  }
];

let currentQuestion = 0;

const answers = questions.map(() => []);

const questionNumber = document.getElementById("questionNumber");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");
const questionCategory = document.getElementById("questionCategory");
const questionTitle = document.getElementById("questionTitle");
const questionDescription = document.getElementById("questionDescription");
const optionsContainer = document.getElementById("optionsContainer");
const backButton = document.getElementById("backButton");
const nextButton = document.getElementById("nextButton");

function renderQuestion() {
  const question = questions[currentQuestion];

  const progress = Math.round(((currentQuestion + 1) / questions.length) * 100);

  questionNumber.textContent = `سؤال ${currentQuestion + 1} از ${questions.length}`;
  progressPercent.textContent = `${progress}٪`;
  progressFill.style.width = `${progress}%`;

  questionCategory.textContent =
    question.category === "type" ? "❤️ MY TYPE" : "🚩 MY RED FLAGS";

  questionTitle.textContent = question.title;
  questionDescription.textContent = question.description;

  optionsContainer.innerHTML = "";

  question.options.forEach((option, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "option-card";
    button.textContent = option;

    if (answers[currentQuestion].includes(index)) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => {
      toggleOption(index);
    });

    optionsContainer.appendChild(button);
  });

  backButton.disabled = currentQuestion === 0;

  nextButton.textContent =
    currentQuestion === questions.length - 1
      ? "مشاهده نتیجه ❤️"
      : "بزن بریم بعدی ←";
}

function toggleOption(index) {
  const selected = answers[currentQuestion];

  if (selected.includes(index)) {
    answers[currentQuestion] = selected.filter(item => item !== index);
  } else {
    if (selected.length >= 6) {
      return;
    }

    selected.push(index);
  }

  renderQuestion();
}

nextButton.addEventListener("click", () => {
  if (currentQuestion < questions.length - 1) {
    currentQuestion++;
    renderQuestion();
  } else {
    showResult();
  }
});

backButton.addEventListener("click", () => {
  if (currentQuestion > 0) {
    currentQuestion--;
    renderQuestion();
  }
});

function showResult() {
  const typeAnswers = [];
  const redFlagAnswers = [];

  questions.forEach((question, questionIndex) => {
    answers[questionIndex].forEach(optionIndex => {
      const selectedOption = question.options[optionIndex];

      if (question.category === "type") {
        typeAnswers.push(selectedOption);
      } else {
        redFlagAnswers.push(selectedOption);
      }
    });
  });

  questionCategory.textContent = "❤️ YOUR RED BLACK PROFILE";
  questionTitle.textContent = "سلیقه‌ات رو پیدا کردیم!";
  questionDescription.textContent = "اینم خلاصه انتخاب‌های تو 😎";

  optionsContainer.innerHTML = `
    <div class="result-section">
      <h3>❤️ My Type</h3>
      <p>${typeAnswers.length ? typeAnswers.join("، ") : "هنوز انتخابی نکردی"}</p>
    </div>

    <div class="result-section">
      <h3>🚩 My Red Flags</h3>
      <p>${redFlagAnswers.length ? redFlagAnswers.join("، ") : "هنوز انتخابی نکردی"}</p>
    </div>
  `;

  questionNumber.textContent = "کوییز تموم شد!";
  progressPercent.textContent = "۱۰۰٪";
  progressFill.style.width = "100%";

  backButton.style.display = "none";
  nextButton.style.display = "none";
}

renderQuestion();

