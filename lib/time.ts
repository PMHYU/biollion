export const DEFAULT_TIMEZONE = "Africa/Casablanca";
export const DIVE_EPOCH = "2026-11-24";

export function appTimezone(): string {
  return process.env.APP_TIMEZONE || DEFAULT_TIMEZONE;
}

export function appToday(now: Date = new Date(), timeZone = appTimezone()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const toUtc = (date: string) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

export function diveNumber(date: string): number {
  return Math.max(1, daysBetween(DIVE_EPOCH, date) + 1);
}

export function effectiveStreak(current: number, lastDate: string | null, today: string): number {
  if (!lastDate) return 0;
  const gap = daysBetween(lastDate, today);
  return gap <= 1 ? current : 0;
}
