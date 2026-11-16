
export const inviteQuestions = [
  {
    id: "q1",
    category: "personality",
    title: "وقتی وارد یک جمع جدید می‌شی، معمولاً چه‌کار می‌کنی؟",
    options: [
      { id: "personality1", text: "اول فضا رو بررسی می‌کنم" },
      { id: "personality2", text: "سریع سر صحبت رو باز می‌کنم" },
      { id: "personality3", text: "منتظر می‌مونم یکی شروع کنه" },
      { id: "personality4", text: "با آدم‌های مختلف آشنا می‌شم" }
    ]
  },
  {
    id: "q2",
    category: "style",
    title: "چه سبک پوششی رو بیشتر می‌پسندی؟",
    options: [
      { id: "style1", text: "اسپورت" },
      { id: "style2", text: "رسمی و شیک" },
      { id: "style3", text: "کژوال و راحت" },
      { id: "style4", text: "خاص و هنری" }
    ]
  },
  {
    id: "q3",
    category: "humor",
    title: "چه مدل شوخی‌ای رو بیشتر دوست داری؟",
    options: [
      { id: "humor1", text: "شوخی‌های بامزه و ساده" },
      { id: "humor2", text: "طنز و کنایه" },
      { id: "humor3", text: "شوخی‌های هوشمندانه" },
      { id: "humor4", text: "شوخی و خنده‌ی همیشگی" }
    ]
  },
  {
    id: "q4",
    category: "lifestyle",
    title: "برای گذروندن اوقات فراغت کدوم رو انتخاب می‌کنی؟",
    options: [
      { id: "lifestyle1", text: "فیلم و سریال" },
      { id: "lifestyle2", text: "بیرون رفتن و گشت‌وگذار" },
      { id: "lifestyle3", text: "بازی و سرگرمی" },
      { id: "lifestyle4", text: "کتاب و فعالیت‌های هنری" }
    ]
  },
  {
    id: "q5",
    category: "communication",
    title: "در ارتباط با دیگران چه چیزی برات مهم‌تره؟",
    options: [
      { id: "communication1", text: "صداقت" },
      { id: "communication2", text: "گفت‌وگوی صمیمی" },
      { id: "communication3", text: "احترام به حریم شخصی" },
      { id: "communication4", text: "درک متقابل" }
    ]
  },
  {
    id: "q6",
    category: "attention",
    title: "چه نوع توجهی رو بیشتر می‌پسندی؟",
    options: [
      { id: "attention1", text: "پیام و احوال‌پرسی" },
      { id: "attention2", text: "وقت گذاشتن" },
      { id: "attention3", text: "حمایت و همراهی" },
      { id: "attention4", text: "توجه به جزئیات کوچک" }
    ]
  },
  {
    id: "q7",
    category: "date",
    title: "برای یک روز تفریحی کدوم رو انتخاب می‌کنی؟",
    options: [
      { id: "date1", text: "کافه و گفت‌وگو" },
      { id: "date2", text: "طبیعت‌گردی" },
      { id: "date3", text: "سینما و سرگرمی" },
      { id: "date4", text: "یک تجربه‌ی تازه و متفاوت" }
    ]
  },
  {
    id: "q8",
    category: "redFlag",
    title: "کدوم رفتار رو بیشتر نمی‌پسندی؟",
    options: [
      { id: "redFlag1", text: "دروغ‌گویی" },
      { id: "redFlag2", text: "بی‌احترامی" },
      { id: "redFlag3", text: "کنترل‌گری" },
      { id: "redFlag4", text: "بی‌توجهی" }
    ]
  },
  {
    id: "q9",
    category: "values",
    title: "کدوم ویژگی برات ارزشمندتره؟",
    options: [
      { id: "values1", text: "مسئولیت‌پذیری" },
      { id: "values2", text: "مهربانی" },
      { id: "values3", text: "اعتمادبه‌نفس" },
      { id: "values4", text: "خلاقیت" }
    ]
  },
  {
    id: "q10",
    category: "personality",
    title: "کدوم توصیف به سلیقه‌ات نزدیک‌تره؟",
    options: [
      { id: "personality5", text: "آدم آروم و متین" },
      { id: "personality6", text: "آدم پرانرژی و اجتماعی" },
      { id: "personality7", text: "آدم مستقل و هدفمند" },
      { id: "personality8", text: "آدم خلاق و ماجراجو" }
    ]
  }
];

// پیدا کردن یک سؤال با شناسه
export function getInviteQuestion(questionId) {
  return inviteQuestions.find(question => question.id === questionId);
}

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
