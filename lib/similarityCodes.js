
const codes = {
  // شخصیت
  "type:personality:funny": "T01",
  "type:personality:calm": "T02",
  "type:personality:energetic": "T03",
  "type:personality:kind": "T04",
  "type:personality:confident": "T05",
  "type:behavior:humor": "T01",
  "type:behavior:attentive": "T33",
  "type:qualities:creative": "T06",
  "type:behavior:honest": "T07",
  "type:behavior:remembers": "T08",
  "type:behavior:supportive": "T09",
  "type:qualities:trustworthy": "T10",
  "type:qualities:social": "T11",
  "type:qualities:ambitious": "T12",

  // استایل
  "type:style:sporty": "T13",
  "type:style:old_money": "T14",
  "type:style:streetwear": "T15",
  "type:style:dark": "T16",
  "type:style:minimal": "T16",
  "type:style:formal": "T17",
  "type:style:artistic": "T18",

  // سرگرمی
  "type:hobbies:gaming": "T19",
  "type:hobbies:art": "T20",
  "type:hobbies:sports": "T21",
  "type:hobbies:movies": "T22",
  "type:hobbies:nature": "T23",
  "type:hobbies:cafe": "T24",

  // ماجراجویی
  "type:qualities:adventurous": "T25",

  // احترام و مرزبندی
  "redFlag:redflag1:disrespect": "T26",
  "redFlag:redflag2:entitled": "T26",
  "redFlag:redflag2:dismissive": "T26",
  "redFlag:redflag3:manipulation": "T26",
  "redFlag:redflag4:anger": "T26",

  "redFlag:redflag1:boundaries": "T27",
  "redFlag:redflag3:secrecy": "T27",
  "redFlag:redflag4:privacy": "T27",

  "redFlag:redflag3:pressure": "T28",
  "redFlag:redflag3:consent": "T28",

  "redFlag:redflag1:controlling": "T29",
  "redFlag:redflag4:choices": "T29",

  // مسئولیت و اعتماد
  "redFlag:redflag2:irresponsible": "T30",
  "redFlag:redflag1:broken_promises": "T31",
  "redFlag:redflag3:promises": "T31",
  "redFlag:redflag2:no_accountability": "T32",
  "redFlag:redflag4:no_apology": "T32",
  "redFlag:redflag4:blaming": "T32",
  "redFlag:redflag1:neglect": "T33",
  "redFlag:redflag2:judgmental": "T34",
  "redFlag:redflag2:comparing": "T35",
  "redFlag:redflag3:mocking": "T35",

  // ارتباط
  "type:qualities:smart": "T36",
  "type:attention:time": "T37",
  "type:attention:words": "T38",
  "type:attention:gifts": "T39",
  "type:attention:help": "T40",
  "type:behavior:surprise": "T41",

  // مدل مو
  "type:hair:curly": "T42",
  "type:hair:short": "T43",
  "type:hair:long": "T44",
  "type:hair:fade": "T45",
  "type:hair:natural": "T46",
  "type:hair:ponytail": "T47",

  // محل و نوع فعالیت
  "type:date:cafe": "T48",
  "type:date:drive": "T49",
  "type:date:amusement": "T50",
  "type:date:restaurant": "T51",
  "type:date:walk": "T52",
  "type:date:travel": "T53",

  // توجه و علایق
  "type:attention:messages": "T54",
  "type:attention:details": "T08"
};

export const similarityCodes = codes;

export function getSimilarityCode(category, questionId, optionId) {
  const key = `${category}:${questionId}:${optionId}`;
  return codes[key] || null;
}
