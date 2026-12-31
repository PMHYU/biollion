export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 16;
const ALLOWED = /^[A-Za-z0-9_.-]+$/;

const BLOCKED_ANYWHERE = [
  "fuck", "shit", "bitch", "cunt", "asshole", "bastard", "whore", "slut", "nigg", "faggot",
  "retard", "rapist", "hitler", "nazi", "porn", "wank", "twat", "pussy", "penis", "vagina",
  "dildo", "boob", "merde", "putain", "salope", "connard", "connasse", "encule", "batard",
  "nique", "zamel", "qahba", "kahba", "9a7ba", "zebi", "tabon", "sharmota",
];
const BLOCKED_WORDS = ["ass", "fag", "sex", "cock", "dick", "rape", "pute", "bite", "cul", "ntm", "fdp", "kys", "tits"];

function deLeet(s: string): string {
  return s
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1|!/g, "i")
    .replace(/3/g, "e")
    .replace(/4|@/g, "a")
    .replace(/5|\$/g, "s")
    .replace(/7/g, "t")
    .replace(/8/g, "b");
}

export function containsProfanity(name: string): boolean {
  const raw = name.toLowerCase();
  const variants = [raw, deLeet(raw)];
  for (const v of variants) {
    const squashed = v.replace(/[^a-z0-9]/g, "");
    if (BLOCKED_ANYWHERE.some((w) => squashed.includes(w))) return true;
    const words = v.split(/[^a-z0-9]+/).filter(Boolean);
    if (words.some((w) => BLOCKED_WORDS.includes(w))) return true;
  }
  return false;
}

export type NicknameCheck = { ok: true; nickname: string } | { ok: false; error: string };

export function checkNickname(input: string): NicknameCheck {
  const nickname = input.trim();
  if (nickname.length < NICKNAME_MIN) return { ok: false, error: `Nickname must be at least ${NICKNAME_MIN} characters.` };
  if (nickname.length > NICKNAME_MAX) return { ok: false, error: `Nickname must be at most ${NICKNAME_MAX} characters.` };
  if (!ALLOWED.test(nickname))
    return { ok: false, error: "Use only letters, numbers, dots, dashes and underscores." };
  if (containsProfanity(nickname)) return { ok: false, error: "Please choose a different nickname." };
  return { ok: true, nickname };
}
