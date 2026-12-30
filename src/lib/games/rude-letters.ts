/**
 * Runs of letters that a scramble must never show by accident. This is only
 * used to shuffle again; it is never shown to anyone.
 */
const RUDE_RUNS: readonly string[] = [
  "anal",
  "anus",
  "arse",
  "ass",
  "bitch",
  "boob",
  "chink",
  "clit",
  "cock",
  "coon",
  "crap",
  "cum",
  "cunt",
  "dick",
  "dyke",
  "fag",
  "fuck",
  "gook",
  "homo",
  "kike",
  "nazi",
  "negro",
  "nigg",
  "paki",
  "penis",
  "piss",
  "porn",
  "prick",
  "pussy",
  "rape",
  "rapist",
  "retard",
  "semen",
  "sex",
  "shit",
  "slag",
  "slut",
  "spaz",
  "spic",
  "tit",
  "turd",
  "twat",
  "wank",
  "whore",
];

export function hasRudeRun(letters: string): boolean {
  const lower = letters.toLowerCase();
  return RUDE_RUNS.some((run) => lower.includes(run));
}
