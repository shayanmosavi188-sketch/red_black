export const similarityCodes = {
  funny: "T01",
  calm: "T02",
  energetic: "T03",
  kind: "T04",
  confident: "T05",
  creative: "T06",
  honest: "T07",
  remembers: "T08",
  supportive: "T09",
  trustworthy: "T10",
  social: "T11",
  ambitious: "T12",

  sporty: "T13",
  old_money: "T14",
  streetwear: "T15",
  minimal: "T16",
  dark: "T16",
  formal: "T17",
  artistic: "T18",

  gaming: "T19",
  art: "T20",
  sports: "T21",
  movies: "T22",
  nature: "T23",
  cafe: "T24",
  travel: "T25",

  disrespect: "T26",
  controlling: "T29",
  boundaries: "T27",
  privacy: "T27",
  secrecy: "T27",
  consent: "T28",
  pressure: "T28",
  choices: "T29",

  irresponsible: "T30",
  broken_promises: "T31",
  promises: "T31",
  no_accountability: "T32",
  no_apology: "T32",
  blaming: "T32",
  neglect: "T33",
  judgmental: "T34",
  comparing: "T35",
  mocking: "T35",

  smart: "T36",
  words: "T38",
  time: "T37",
  gifts: "T39",
  help: "T40",
  surprise: "T41"
};

export function getSimilarityCode(optionId) {
  return similarityCodes[optionId] || null;
}
