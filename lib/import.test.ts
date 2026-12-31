import { describe, expect, it } from "vitest";
import { parseCsv, parseImport } from "./import";

describe("parseCsv", () => {
  it("handles quotes, commas inside quotes, escaped quotes and CRLF", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });
});

describe("parseImport", () => {
  it("reads a study CSV with | separated lists", () => {
    const csv = [
      "id,question,subtopic,level,answer,aliases,exact_aliases,near_misses,explanation",
      'q1,"Which enzyme unwinds DNA?",D1.1,sl,helicase,DNA helicase,,ligase|primase,"Helicase breaks hydrogen bonds between bases."',
    ].join("\n");
    const r = parseImport(csv);
    expect(r.errors).toEqual([]);
    expect(r.study[0]).toMatchObject({ id: "q1", level: "SL", answer: "helicase", nearMisses: ["ligase", "primase"] });
  });

  it("groups a prompt CSV into one prompt per prompt_id", () => {
    const csv = [
      "prompt_id,prompt,subtopic,level,canonical,aliases,exact_aliases,prior,note,near_misses",
      "p1,Name a polysaccharide,B1.1,SL,starch,,,5,,glucose",
      "p1,Name a polysaccharide,B1.1,SL,glycogen,,,5,,",
    ].join("\n");
    const r = parseImport(csv);
    expect(r.errors).toEqual([]);
    expect(r.prompts).toHaveLength(1);
    expect(r.prompts[0].answers.map((a) => a.canonical)).toEqual(["starch", "glycogen"]);
    expect(r.prompts[0].nearMisses).toEqual(["glucose"]);
  });

  it("reads the JSON export bundle and reports invalid items", () => {
    const r = parseImport(
      JSON.stringify({
        prompts: [{ id: "p1", text: "Name a sugar", subtopic: "B1.1", level: "SL", answers: [{ canonical: "glucose", prior: 5 }] }],
        study: [{ id: "bad", question: "?", subtopic: "Z9.9", level: "SL", answer: "x", explanation: "x" }],
      }),
    );
    expect(r.prompts).toHaveLength(1);
    expect(r.study).toHaveLength(0);
    expect(r.errors[0]).toMatch(/Study question bad/);
  });

  it("rejects an unknown CSV header", () => {
    expect(parseImport("foo,bar\n1,2").errors[0]).toMatch(/Unrecognised CSV header/);
  });
});
