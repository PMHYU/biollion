export interface PickablePrompt {
  id: string;
  theme: string;
}

export const DAILY_SET_SIZE = 7;
export const NO_REPEAT_DAYS = 30;
const THEMES = ["A", "B", "C", "D"];

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickDailyPrompts(date: string, pool: PickablePrompt[], recentlyUsed: Set<string>): string[] {
  const rand = mulberry32(hashString(`biollion:${date}`));
  const sorted = [...pool].sort((a, b) => a.id.localeCompare(b.id));
  const fresh = sorted.filter((p) => !recentlyUsed.has(p.id));
  const source = fresh.length >= DAILY_SET_SIZE ? fresh : sorted;

  const byTheme = new Map(THEMES.map((t) => [t, shuffled(source.filter((p) => p.theme === t), rand)]));
  const themeOrder = shuffled(THEMES, rand);
  const slots = new Map(themeOrder.map((t, i) => [t, i === 3 ? 1 : 2]));

  const picked: string[] = [];
  for (const t of themeOrder) {
    picked.push(...(byTheme.get(t) ?? []).slice(0, slots.get(t)).map((p) => p.id));
  }
  if (picked.length < DAILY_SET_SIZE) {
    const rest = shuffled(source.filter((p) => !picked.includes(p.id)), rand);
    picked.push(...rest.slice(0, DAILY_SET_SIZE - picked.length).map((p) => p.id));
  }
  return shuffled(picked, rand).slice(0, DAILY_SET_SIZE);
}
