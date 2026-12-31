import { describe, expect, it } from "vitest";
import { checkNickname, containsProfanity } from "./nickname";

describe("checkNickname", () => {
  it("accepts normal names and trims spaces", () => {
    expect(checkNickname("  krill_king ")).toEqual({ ok: true, nickname: "krill_king" });
    expect(checkNickname("Sara.B-2")).toMatchObject({ ok: true });
  });
  it("enforces 3–16 characters", () => {
    expect(checkNickname("ab").ok).toBe(false);
    expect(checkNickname("a".repeat(17)).ok).toBe(false);
    expect(checkNickname("abc").ok).toBe(true);
  });
  it("rejects spaces and symbols", () => {
    expect(checkNickname("two words").ok).toBe(false);
    expect(checkNickname("emoji🐟").ok).toBe(false);
  });
});

describe("containsProfanity", () => {
  it("catches blocked words, including leetspeak and inside names", () => {
    expect(containsProfanity("sh1tlord")).toBe(true);
    expect(containsProfanity("xX_fuck_Xx")).toBe(true);
    expect(containsProfanity("putain99")).toBe(true);
  });
  it("only blocks short words when they stand alone", () => {
    expect(containsProfanity("dick")).toBe(true);
    expect(containsProfanity("Dickson")).toBe(false);
    expect(containsProfanity("Cassie")).toBe(false);
    expect(containsProfanity("Essex")).toBe(false);
  });
});
