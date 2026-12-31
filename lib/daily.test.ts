import { describe, expect, it } from "vitest";
import { pickDailyPrompts } from "./daily-set";
import { estimateShare, tierForShare } from "./tiers";
import { addDays, appToday, daysBetween, diveNumber, effectiveStreak } from "./time";

describe("rarity scoring", () => {
  it("uses only the prior when nobody else has played", () => {
    expect(estimateShare(0, 0, 5)).toBeCloseTo(0.6);
    expect(estimateShare(0, 0, 1)).toBeCloseTo(0.015);
  });
  it("lets the first player of the day reach Mr. Harts and Deep cut", () => {
    expect(tierForShare(estimateShare(0, 0, 1)).id).toBe("mrharts");
    expect(tierForShare(estimateShare(0, 0, 2)).id).toBe("deepcut");
  });
  it("blends real counts with the prior (K = 8)", () => {
    expect(estimateShare(10, 12, 3)).toBeCloseTo(0.56);
  });
  it("maps shares to tiers at the spec thresholds", () => {
    expect(tierForShare(0.019).id).toBe("mrharts");
    expect(tierForShare(0.02).id).toBe("deepcut");
    expect(tierForShare(0.059).id).toBe("deepcut");
    expect(tierForShare(0.11).id).toBe("rare");
    expect(tierForShare(0.2).id).toBe("schooler");
    expect(tierForShare(0.49).id).toBe("goldfish");
    expect(tierForShare(0.5).id).toBe("plankton");
  });
  it("gives two players with the same answer fewer points than one with a rare answer", () => {
    const common = tierForShare(estimateShare(10, 20, 5));
    const rare = tierForShare(estimateShare(0, 20, 1));
    expect(rare.points).toBeGreaterThan(common.points);
    expect(rare.id).toBe("mrharts");
  });
});

describe("daily set picking", () => {
  const pool = ["A", "B", "C", "D"].flatMap((t) => Array.from({ length: 30 }, (_, i) => ({ id: `${t}${i}`, theme: t })));

  it("picks 7 distinct prompts covering all four themes", () => {
    const ids = pickDailyPrompts("2026-12-01", pool, new Set());
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(new Set(ids.map((id) => id[0])).size).toBe(4);
  });
  it("is deterministic for a date and independent of pool order", () => {
    const a = pickDailyPrompts("2026-12-01", pool, new Set());
    const b = pickDailyPrompts("2026-12-01", [...pool].reverse(), new Set());
    expect(a).toEqual(b);
    expect(pickDailyPrompts("2026-12-02", pool, new Set())).not.toEqual(a);
  });
  it("avoids recently used prompts", () => {
    const recent = new Set(pool.filter((p) => !p.id.endsWith("0") && !p.id.endsWith("1")).map((p) => p.id));
    const ids = pickDailyPrompts("2026-12-01", pool, recent);
    expect(ids.every((id) => !recent.has(id))).toBe(true);
  });
  it("still returns 7 when the pool is small", () => {
    expect(pickDailyPrompts("2026-12-01", pool.slice(0, 9), new Set())).toHaveLength(7);
  });
});

describe("dates and streaks", () => {
  it("computes today in Casablanca", () => {
    expect(appToday(new Date("2026-07-01T23:30:00Z"), "Africa/Casablanca")).toBe("2026-07-02");
    expect(appToday(new Date("2026-07-01T22:30:00Z"), "Africa/Casablanca")).toBe("2026-07-01");
  });
  it("does date arithmetic across months", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(daysBetween("2026-11-24", "2026-12-24")).toBe(30);
    expect(diveNumber("2026-11-24")).toBe(1);
    expect(diveNumber("2026-11-25")).toBe(2);
  });
  it("drops a streak after a missed day", () => {
    expect(effectiveStreak(5, "2026-12-01", "2026-12-01")).toBe(5);
    expect(effectiveStreak(5, "2026-12-01", "2026-12-02")).toBe(5);
    expect(effectiveStreak(5, "2026-12-01", "2026-12-03")).toBe(0);
    expect(effectiveStreak(0, null, "2026-12-03")).toBe(0);
  });
});
