import { describe, expect, it } from "vitest";
import { matchAnswer, matchSingle } from "@/lib/matching";
import { loadContent } from "./load";
import { answerSlug } from "./schema";

const { promptFiles, studyFiles, problems } = loadContent();

describe("seed content", () => {
  it("parses without schema problems", () => {
    expect(problems).toEqual([]);
  });

  it("every accepted form of every prompt answer matches that answer exactly", () => {
    const failures: string[] = [];
    for (const { data } of promptFiles) {
      for (const p of data.prompts) {
        const answers = p.answers.map((a) => ({ id: answerSlug(a.canonical), ...a }));
        for (const a of answers) {
          for (const form of [a.canonical, ...a.aliases, ...a.exactAliases]) {
            const r = matchAnswer(form, answers, { nearMisses: p.nearMisses });
            if (!r.matched || r.canonicalId !== a.id || r.wasFuzzy)
              failures.push(`${p.id} "${form}" → ${r.canonical ?? r.reason} (expected ${a.canonical})`);
          }
        }
        for (const nm of p.nearMisses) {
          const r = matchAnswer(nm, answers, { nearMisses: p.nearMisses });
          if (r.matched) failures.push(`${p.id} near-miss "${nm}" was accepted as ${r.canonical}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("every accepted form of every study answer is accepted, and near-misses are not", () => {
    const failures: string[] = [];
    for (const { data } of studyFiles) {
      for (const q of data.questions) {
        const target = { canonical: q.answer, aliases: q.aliases, exactAliases: q.exactAliases, exactOnly: q.exactOnly };
        for (const form of [q.answer, ...q.aliases, ...q.exactAliases]) {
          const r = matchSingle(form, target, { nearMisses: q.nearMisses });
          if (!r.matched || r.wasFuzzy) failures.push(`${q.id} "${form}" → ${r.reason}`);
        }
        for (const nm of q.nearMisses) {
          const r = matchSingle(nm, target, { nearMisses: q.nearMisses });
          if (r.matched) failures.push(`${q.id} near-miss "${nm}" was accepted`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
