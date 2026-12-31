import { describe, expect, it } from "vitest";
import { scoreChronologically } from "./rescore-core";

describe("scoreChronologically", () => {
  it("scores each player against only the players who locked before them", () => {
    const res = scoreChronologically([
      { key: "b", answerId: "starch", prior: 5, at: "2026-12-01T08:02:00Z" },
      { key: "a", answerId: "starch", prior: 5, at: "2026-12-01T08:01:00Z" },
      { key: "c", answerId: "callose", prior: 1, at: "2026-12-01T08:03:00Z" },
    ]);
    expect(res.get("a")?.tier).toBe("plankton");
    expect(res.get("b")?.share).toBeCloseTo(5.8 / 9);
    expect(res.get("c")?.tier).toBe("mrharts");
  });

  it("is independent of input order", () => {
    const events = [
      { key: "x", answerId: "a1", prior: 3, at: "2026-12-01T09:00:00Z" },
      { key: "y", answerId: "a1", prior: 3, at: "2026-12-01T10:00:00Z" },
    ];
    const one = scoreChronologically(events);
    const two = scoreChronologically([...events].reverse());
    expect([...one]).toEqual([...two]);
  });
});
