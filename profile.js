
import { auth, db } from "./firebase.js";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

const questionSets = {
  female: [
    {
      category: "personality",
      id: "personality1",
      title: "رفیقات معمولاً تو رو با چه اخلاقی می‌شناسن؟",
      description: "چندتا گزینه که واقعاً شبیه خودته انتخاب کن!",
      options: [
        ["funny", "شوخ و خنده‌رو 😂"],
        ["calm", "آروم و خونسرد 🌿"],
        ["social", "اجتماعی و پرحرف 🗣️"],
        ["shy", "خجالتی و کم‌حرف 🙈"],
        ["independent", "مستقل و خودساخته 💪"],
        ["creative", "خلاق و خیال‌پرداز 🎨"]
      ]
    },
    {
      category: "personality",
      id: "personality2",
      title: "توی جمع بیشتر چه مدلی هستی؟",
      description: "وایب اجتماعیت رو مشخص کن!",
      options: [
        ["leader", "معمولاً جمع رو می‌چرخونم 😎"],
        ["listener", "بیشتر گوش می‌دم 👂"],
        ["joker", "مسئول خنده‌های جمعم 😂"],
        ["observer", "اول همه‌چی رو زیر نظر می‌گیرم 👀"],
        ["talkative", "با همه گرم می‌گیرم 💬"],
        ["quiet", "ترجیح می‌دم آروم باشم 🌙"]
      ]
    },
    {
      category: "personality",
      id: "personality3",
      title: "وقتی یه مشکل پیش میاد چه واکنشی داری؟",
      description: "نسخه واقعی خودتو انتخاب کن!",
      options: [
        ["logical", "منطقی بررسیش می‌کنم 🧠"],
        ["emotional", "اول احساساتم درگیر می‌شه ❤️"],
        ["solution", "سریع دنبال راه‌حل می‌گردم 🔍"],
        ["patient", "صبورانه جلو می‌رم 🌱"],
        ["talk", "با یکی مشورت می‌کنم 💬"],
        ["creative", "یه راه متفاوت پیدا می‌کنم 💡"]
      ]
    },
    {
      category: "personality",
      id: "personality4",
      title: "کدوم ویژگی بیشتر بهت میاد؟",
      description: "چندتا ویژگی اصلی خودت رو بردار!",
      options: [
        ["ambitious", "هدفمند و بلندپرواز 🚀"],
        ["sensitive", "احساساتی و حساس 💗"],
        ["adventurous", "ماجراجو و کنجکاو ✈️"],
        ["organized", "منظم و برنامه‌ریز 📅"],
        ["spontaneous", "لحظه‌ای و بدون برنامه 🎉"],
        ["perfectionist", "دقیق و کمال‌گرا ✨"]
      ]
    },
    {
      category: "style",
      id: "style1",
      title: "استایلت بیشتر کدوم طرفاست؟",
      description: "ببینیم کمد لباست چه وایبی داره!",
      options: [
        ["minimal", "مینیمال و ساده 🤍"],
        ["sporty", "اسپرت و راحت 👟"],
        ["old_money", "Old Money 🕶️"],
        ["streetwear", "استریت‌ویر و خیابونی 🧢"],
        ["classic", "کلاسیک و شیک ✨"],
        ["artistic", "هنری و متفاوت 🎨"]
      ]
    },
    {
      category: "style",
      id: "style2",
      title: "برای یه بیرون رفتن معمولی چی می‌پوشی؟",
      description: "استایل روزمره‌ات رو انتخاب کن!",
      options: [
        ["jeans", "جین و تیشرت 👖"],
        ["oversize", "لباس‌های اورسایز"],
        ["sport", "ست اسپرت"],
        ["casual", "کژوال و راحت"],
        ["formal", "مرتب و رسمی"],
        ["mixed", "ترکیبی و سلیقه‌ای"]
      ]
    },
    {
      category: "style",
      id: "style3",
      title: "بیشتر چه رنگ‌هایی توی لباست پیدا می‌شه؟",
      description: "پالت رنگی کمدتو انتخاب کن!",
      options: [
        ["black", "مشکی و تیره 🖤"],
        ["white", "سفید و روشن 🤍"],
        ["neutral", "رنگ‌های خنثی"],
        ["pastel", "پاستلی و ملایم 🌸"],
        ["colorful", "رنگی و شاد 🌈"],
        ["earth", "رنگ‌های طبیعت 🌿"]
      ]
    },
    {
      category: "style",
      id: "style4",
      title: "اکسسوری موردعلاقه‌ات چیه؟",
      description: "جزئیات استایل هم مهمه!",
      options: [
        ["watch", "ساعت ⌚"],
        ["jewelry", "زیورآلات ظریف ✨"],
        ["bag", "کیف خاص 👜"],
        ["sneakers", "کتونی 👟"],
        ["glasses", "عینک 🕶️"],
        ["none", "سادگی بدون اکسسوری"]
      ]
    },
    {
      category: "interests",
      id: "interest1",
      title: "اگه یه روز کامل وقت آزاد داشته باشی چیکار می‌کنی؟",
      description: "سرگرمی‌های محبوبت رو انتخاب کن!",
      options: [
        ["movie", "فیلم و سریال 🎬"],
        ["music", "موسیقی و کنسرت 🎧"],
        ["shopping", "گشت‌وگذار و خرید 🛍️"],
        ["gaming", "گیم و تکنولوژی 🎮"],
        ["friends", "دورهمی با دوستا ☕"],
        ["nature", "طبیعت‌گردی 🌲"]
      ]
    },
    {
      category: "interests",
      id: "interest2",
      title: "بیشتر به کدوم دنیای هنری علاقه داری؟",
      description: "ببینیم ذوق هنریت کجاست!",
      options: [
        ["painting", "نقاشی و طراحی 🎨"],
        ["photography", "عکاسی 📸"],
        ["dance", "رقص و حرکت 💃"],
        ["acting", "تئاتر و بازیگری 🎭"],
        ["writing", "نوشتن و داستان ✍️"],
        ["music", "نواختن ساز و موسیقی 🎹"]
      ]
    },
    {
      category: "interests",
      id: "interest3",
      title: "کدوم موضوع می‌تونه ساعت‌ها سرگرمت کنه؟",
      description: "از اون علاقه‌های عمیقت بگو!",
      options: [
        ["technology", "تکنولوژی و هوش مصنوعی 🤖"],
        ["psychology", "روان‌شناسی 🧠"],
        ["fashion", "مد و فشن 👗"],
        ["science", "علم و کشف چیزای جدید 🔬"],
        ["history", "تاریخ و فرهنگ 📚"],
        ["business", "کسب‌وکار و کارآفرینی 💼"]
      ]
    },
    {
      category: "interests",
      id: "interest4",
      title: "کدوم برنامه بیشتر هیجان‌زده‌ات می‌کنه؟",
      description: "پلن موردعلاقه‌ات رو بردار!",
      options: [
        ["travel", "سفر و کشف جاهای جدید ✈️"],
        ["concert", "کنسرت و رویداد موسیقی 🎤"],
        ["sports", "ورزش و فعالیت گروهی ⚽"],
        ["cafe", "کافه‌گردی ☕"],
        ["festival", "جشنواره و رویداد هنری 🎭"],
        ["home", "یه روز آروم توی خونه 🏡"]
      ]
    }
  ],

  male: [
    {
      category: "personality",
      id: "personality1",
      title: "رفیقات معمولاً تو رو با چه اخلاقی می‌شناسن؟",
      description: "ببینیم چه جور آدمی هستی!",
      options: [
        ["funny", "شوخ و پایه خنده 😂"],
        ["calm", "آروم و منطقی 🌿"],
        ["social", "اجتماعی و خوش‌صحبت 🗣️"],
        ["shy", "کم‌حرف و خجالتی 🙈"],
        ["independent", "مستقل و خودساخته 💪"],
        ["creative", "خلاق و ایده‌پرداز 💡"]
      ]
    },
    {
      category: "personality",
      id: "personality2",
      title: "توی جمع رفقا چه نقشی داری؟",
      description: "نقشت توی گروه رو مشخص کن!",
      options: [
        ["leader", "معمولاً لیدر جمعم 😎"],
        ["joker", "مسئول خنده و شوخی 😂"],
        ["listener", "بیشتر شنونده‌ام 👂"],
        ["planner", "برنامه‌ریز گروه 📅"],
        ["adventurous", "پایه هر ماجراجویی 🔥"],
        ["observer", "بیشتر تماشاچی‌ام 👀"]
      ]
    },
    {
      category: "personality",
      id: "personality3",
      title: "وقتی با یه چالش روبه‌رو می‌شی چیکار می‌کنی؟",
      description: "سبک برخوردت رو انتخاب کن!",
      options: [
        ["logical", "منطقی حلش می‌کنم 🧠"],
        ["patient", "صبور می‌مونم 🌱"],
        ["solution", "سریع دنبال راه‌حل می‌رم 🔍"],
        ["consult", "با بقیه مشورت می‌کنم 💬"],
        ["creative", "راه جدید پیدا می‌کنم 💡"],
        ["persistent", "تا حل نشه ولش نمی‌کنم 💪"]
      ]
    },
    {
      category: "personality",
      id: "personality4",
      title: "کدوم ویژگی بیشتر معرف توئه؟",
      description: "چندتا گزینه که بهت نزدیک‌تره انتخاب کن!",
      options: [
        ["ambitious", "هدفمند و بلندپرواز 🚀"],
        ["disciplined", "منظم و باانضباط 📅"],
        ["sensitive", "احساساتی و همدل ❤️"],
        ["adventurous", "ماجراجو و کنجکاو ✈️"],
        ["spontaneous", "اهل اتفاق‌های یهویی 🎉"],
        ["perfectionist", "دقیق و کمال‌گرا ✨"]
      ]
    },
    {
      category: "style",
      id: "style1",
      title: "معمولاً چه تیپی می‌زنی؟",
      description: "استایل خودتو مشخص کن!",
      options: [
        ["minimal", "مینیمال و ساده 🤍"],
        ["sporty", "اسپرت و راحت 👟"],
        ["old_money", "Old Money 🕶️"],
        ["streetwear", "لش و خیابونی 🧢"],
        ["classic", "کلاسیک و مرتب ✨"],
        ["artistic", "هنری و متفاوت 🎨"]
      ]
    },
    {
      category: "style",
      id: "style2",
      title: "برای یه دورهمی معمولی چی می‌پوشی؟",
      description: "انتخاب همیشگی کمدت چیه؟",
      options: [
        ["jeans", "جین و تیشرت 👖"],
        ["oversize", "اورسایز و لش"],
        ["sport", "ست ورزشی"],
        ["casual", "کژوال و راحت"],
        ["formal", "پیراهن و استایل رسمی"],
        ["mixed", "ترکیبی و سلیقه‌ای"]
      ]
    },
    {
      category: "style",
      id: "style3",
      title: "چه رنگ‌هایی بیشتر توی لباست هست؟",
      description: "پالت رنگی خودتو انتخاب کن!",
      options: [
        ["black", "مشکی و تیره 🖤"],
        ["white", "سفید و روشن 🤍"],
        ["neutral", "رنگ‌های خنثی"],
        ["pastel", "رنگ‌های ملایم"],
        ["colorful", "رنگی و پرانرژی 🌈"],
        ["earth", "رنگ‌های طبیعت 🌿"]
      ]
    },
    {
      category: "style",
      id: "style4",
      title: "کدوم آیتم رو بیشتر استفاده می‌کنی؟",
      description: "جزئیات استایلت رو مشخص کن!",
      options: [
        ["watch", "ساعت ⌚"],
        ["sneakers", "کتونی 👟"],
        ["cap", "کلاه 🧢"],
        ["glasses", "عینک 🕶️"],
        ["bracelet", "دستبند"],
        ["none", "بدون اکسسوری"]
      ]
    },
    {
      category: "interests",
      id: "interest1",
      title: "اگه یه روز کامل آزاد باشی، چیکار می‌کنی؟",
      description: "تفریحات موردعلاقه‌ات رو انتخاب کن!",
      options: [
        ["gaming", "گیم و تکنولوژی 🎮"],
        ["movie", "فیلم و سریال 🎬"],
        ["music", "موسیقی و کنسرت 🎧"],
        ["friends", "دورهمی با رفقا ☕"],
        ["sports", "ورزش و فعالیت ⚽"],
        ["nature", "طبیعت‌گردی 🌲"]
      ]
    },
    {
      category: "interests",
      id: "interest2",
      title: "کدوم سرگرمی هنری بیشتر بهت میاد؟",
      description: "هنر موردعلاقه‌ات رو انتخاب کن!",
      options: [
        ["music", "موسیقی و ساز 🎹"],
        ["photography", "عکاسی 📸"],
        ["acting", "تئاتر و بازیگری 🎭"],
        ["design", "طراحی و گرافیک 🎨"],
        ["writing", "نوشتن و داستان ✍️"],
        ["film", "ساخت فیلم و تدوین 🎬"]
      ]
    },
    {
      category: "interests",
      id: "interest3",
      title: "کدوم موضوع بیشتر جذبت می‌کنه؟",
      description: "علاقه‌های عمیقت رو مشخص کن!",
      options: [
        ["technology", "تکنولوژی و هوش مصنوعی 🤖"],
        ["cars", "ماشین و دنیای خودرو 🚗"],
        ["psychology", "روان‌شناسی 🧠"],
        ["science", "علم و اختراعات 🔬"],
        ["business", "کسب‌وکار و کارآفرینی 💼"],
        ["history", "تاریخ و فرهنگ 📚"]
      ]
    },
    {
      category: "interests",
      id: "interest4",
      title: "کدوم برنامه بیشتر بهت می‌چسبه؟",
      description: "پلن آخر رو انتخاب کن!",
      options: [
        ["travel", "سفر و جاده‌گردی ✈️"],
        ["concert", "کنسرت و موسیقی 🎤"],
        ["sports", "مسابقه و ورزش ⚽"],
        ["cafe", "کافه‌گردی ☕"],
        ["festival", "جشنواره و رویداد 🎭"],
        ["home", "استراحت توی خونه 🏡"]
      ]
    }
  ]
};

let questions = [];
let answers = [];
let currentQuestion = 0;
let currentGender = null;
let currentUser = null;
let isSaving = false;

const questionCategory = document.getElementById("questionCategory");
const questionTitle = document.getElementById("questionTitle");
const questionDescription = document.getElementById("questionDescription");
const optionsContainer = document.getElementById("optionsContainer");
const sectionName = document.getElementById("sectionName");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");
const backBtn = document.getElementById("backBtn");
const nextBtn = document.getElementById("nextBtn");
const message = document.getElementById("message");

// منتظر آماده‌شدن وضعیت ورود Firebase می‌مانیم.
function waitForAuth() {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => {};

    unsubscribe = onAuthStateChanged(
      auth,
      user => {
        unsubscribe();
        resolve(user);
      },
      error => {
        unsubscribe();
        reject(error);
      }
    );
  });
}

function getSectionName(category) {
  const names = {
    personality: "شخصیت من",
    style: "استایل من",
    interests: "علایق من"
  };

  return names[category] || "پروفایل من";
}

function renderQuestion() {
  const question = questions[currentQuestion];

  if (!question) return;

  const progress = Math.round(
    ((currentQuestion + 1) / questions.length) * 100
  );

  sectionName.textContent = getSectionName(question.category);

  progressText.textContent =
    `سؤال ${currentQuestion + 1} از ${questions.length}`;

  progressFill.style.width = `${progress}%`;

  questionCategory.textContent = {
    personality: "🧠 MY PERSONALITY",
    style: "👕 MY STYLE",
    interests: "🎮 MY INTERESTS"
  }[question.category];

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

  backBtn.disabled = currentQuestion === 0;
  nextBtn.disabled = isSaving;

  nextBtn.textContent =
    currentQuestion === questions.length - 1
      ? "ذخیره پروفایل 🔥"
      : "بعدی ←";
}

function toggleOption(id, label) {
  const selected = answers[currentQuestion];

  const index = selected.findIndex(item => item.id === id);

  if (index >= 0) {
    selected.splice(index, 1);
  } else {
    selected.push({ id, label });
  }

  renderQuestion();
}

nextBtn.addEventListener("click", async () => {
  if (isSaving || !questions.length) return;

  message.textContent = "";

  if (currentQuestion < questions.length - 1) {
    currentQuestion++;
    renderQuestion();
  } else {
    await saveProfile();
  }
});

backBtn.addEventListener("click", () => {
  if (currentQuestion > 0 && !isSaving) {
    currentQuestion--;
    renderQuestion();
  }
});

async function initializeQuiz() {
  try {
    // مهم: ابتدا منتظر آماده‌شدن وضعیت ورود می‌مانیم.
    currentUser = await waitForAuth();

    if (!currentUser) {
      throw new Error(
        "برای تکمیل پروفایل ابتدا وارد حساب کاربری شو."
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
    console.error("Initialize profile error:", error);

    questionCategory.textContent = "RED BLACK";
    questionTitle.textContent = "یه مشکلی پیش اومده!";
    questionDescription.textContent =
      error.message || "خطای نامشخصی رخ داده است.";

    optionsContainer.replaceChildren();
    backBtn.style.display = "none";
    nextBtn.style.display = "none";
  }
}

async function saveProfile() {
  if (isSaving) return;

  try {
    // از کاربر تأییدشده‌ای که در مرحله ورود دریافت کردیم استفاده می‌کنیم.
    const user = currentUser || await waitForAuth();

    if (!user) {
      throw new Error("ابتدا وارد حساب کاربری شو.");
    }

    currentUser = user;

    const profile = {
      gender: currentGender,
      personality: [],
      style: [],
      interests: []
    };

    const details = [];

    questions.forEach((question, index) => {
      answers[index].forEach(answer => {
        profile[question.category].push(answer.label);

        details.push({
          questionId: question.id,
          category: question.category,
          optionId: answer.id,
          label: answer.label
        });
      });
    });

    isSaving = true;
    nextBtn.disabled = true;
    backBtn.disabled = true;
    nextBtn.textContent = "در حال ذخیره...";

    const idToken = await user.getIdToken();

    const response = await fetch("/api/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`
      },
      body: JSON.stringify({
        myProfile: profile,
        profileDetails: details
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "ذخیره پروفایل ناموفق بود."
      );
    }

    showResult(profile);

  } catch (error) {
    console.error("Save profile error:", error);

    message.textContent =
      error.message || "ذخیره اطلاعات انجام نشد. دوباره تلاش کن.";

    nextBtn.textContent = "تلاش مجدد 🔄";

  } finally {
    isSaving = false;

    if (nextBtn.style.display !== "none") {
      nextBtn.disabled = false;
    }

    if (backBtn.style.display !== "none") {
      backBtn.disabled = currentQuestion === 0;
    }
  }
}

function showResult(profile) {
  questionCategory.textContent = "🔥 MY RED BLACK PROFILE";

  questionTitle.textContent = "پروفایلت تکمیل شد!";

  questionDescription.textContent =
    "حالا بقیه می‌تونن با شخصیت و علایقت آشنا بشن.";

  optionsContainer.replaceChildren();

  const sections = [
    ["🧠 شخصیت من", profile.personality],
    ["👕 استایل من", profile.style],
    ["🎮 علایق من", profile.interests]
  ];

  sections.forEach(([title, items]) => {
    const section = document.createElement("div");

    section.className = "result-section";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const paragraph = document.createElement("p");

    paragraph.textContent = items.length
      ? items.join("، ")
      : "هنوز گزینه‌ای انتخاب نشده.";

    section.append(heading, paragraph);

    optionsContainer.appendChild(section);
  });

  const usersButton = document.createElement("button");

  usersButton.type = "button";
  usersButton.className = "option-card";
  usersButton.textContent = "ورود به صفحه کاربران ←";

  usersButton.addEventListener("click", () => {
    window.location.href = "users.html";
  });

  optionsContainer.appendChild(usersButton);

  sectionName.textContent = "پروفایل تکمیل شد";
  progressText.textContent = "۱۰۰٪";
  progressFill.style.width = "100%";

  backBtn.style.display = "none";
  nextBtn.style.display = "none";

  message.textContent = "";
}

initializeQuiz();
