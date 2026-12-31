import "server-only";
import { answerSlug } from "@/content/schema";
import type { ImportPrompt, ImportStudy } from "./import";
import { adminDb } from "./supabase/admin";

interface PromptRow {
  id: string;
  content_id: string | null;
  text: string;
  subtopic: string;
  level: "SL" | "HL";
  active: boolean;
  reviewed: boolean;
  prompt_answers: {
    canonical: string;
    aliases: string[];
    exact_aliases: string[];
    exact_only: boolean;
    prior_popularity: number;
    note: string | null;
  }[];
  prompt_near_misses: { text: string }[];
}

export async function exportAll(): Promise<{ exportedAt: string; prompts: ImportPrompt[]; study: ImportStudy[] }> {
  const db = adminDb();
  const [{ data: prompts }, { data: study }] = await Promise.all([
    db
      .from("prompts")
      .select(
        "id, content_id, text, subtopic, level, active, reviewed, prompt_answers(canonical, aliases, exact_aliases, exact_only, prior_popularity, note), prompt_near_misses(text)",
      )
      .order("subtopic"),
    db.from("study_questions").select("*").order("subtopic"),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    prompts: ((prompts ?? []) as unknown as PromptRow[]).map((p) => ({
      id: p.content_id ?? p.id,
      text: p.text,
      subtopic: p.subtopic,
      level: p.level,
      active: p.active,
      reviewed: p.reviewed,
      answers: p.prompt_answers
        .map((a) => ({
          canonical: a.canonical,
          aliases: a.aliases,
          exactAliases: a.exact_aliases,
          exactOnly: a.exact_only,
          prior: a.prior_popularity,
          ...(a.note ? { note: a.note } : {}),
        }))
        .sort((x, y) => x.canonical.localeCompare(y.canonical)),
      nearMisses: p.prompt_near_misses.map((n) => n.text).sort(),
    })),
    study: (study ?? []).map((q) => ({
      id: q.content_id ?? q.id,
      question: q.question,
      subtopic: q.subtopic,
      level: q.level,
      answer: q.answer_canonical,
      aliases: q.aliases,
      exactAliases: q.exact_aliases,
      exactOnly: q.exact_only,
      nearMisses: q.near_misses,
      explanation: q.explanation,
      active: q.active,
      reviewed: q.reviewed,
    })),
  };
}

export interface DiffLine {
  kind: "new" | "changed" | "same";
  type: "prompt" | "study";
  id: string;
  label: string;
  details?: string;
}

const sortAnswers = (p: ImportPrompt) =>
  [...p.answers]
    .map((a) => ({ ...a, aliases: [...a.aliases].sort(), exactAliases: [...a.exactAliases].sort() }))
    .sort((x, y) => x.canonical.localeCompare(y.canonical));

export async function diffImport(prompts: ImportPrompt[], study: ImportStudy[]): Promise<DiffLine[]> {
  const current = await exportAll();
  const curP = new Map(current.prompts.map((p) => [p.id, p]));
  const curS = new Map(current.study.map((q) => [q.id, q]));
  const lines: DiffLine[] = [];

  for (const p of prompts) {
    const c = curP.get(p.id);
    if (!c) {
      lines.push({ kind: "new", type: "prompt", id: p.id, label: p.text, details: `${p.answers.length} answers` });
      continue;
    }
    const changes: string[] = [];
    if (c.text !== p.text) changes.push("text");
    if (c.subtopic !== p.subtopic) changes.push(`subtopic ${c.subtopic}→${p.subtopic}`);
    if (c.level !== p.level) changes.push(`level ${c.level}→${p.level}`);
    const before = new Map(sortAnswers(c).map((a) => [answerSlug(a.canonical), JSON.stringify(a)]));
    const after = new Map(sortAnswers(p).map((a) => [answerSlug(a.canonical), JSON.stringify(a)]));
    const added = [...after.keys()].filter((k) => !before.has(k)).length;
    const removed = [...before.keys()].filter((k) => !after.has(k)).length;
    const edited = [...after].filter(([k, v]) => before.has(k) && before.get(k) !== v).length;
    if (added) changes.push(`+${added} answers`);
    if (removed) changes.push(`−${removed} answers`);
    if (edited) changes.push(`${edited} answers edited`);
    if (JSON.stringify([...c.nearMisses].sort()) !== JSON.stringify([...p.nearMisses].sort())) changes.push("near-misses");
    if (p.active !== undefined && p.active !== c.active) changes.push(p.active ? "activate" : "deactivate");
    lines.push({ kind: changes.length ? "changed" : "same", type: "prompt", id: p.id, label: p.text, details: changes.join(", ") });
  }

  for (const q of study) {
    const c = curS.get(q.id);
    if (!c) {
      lines.push({ kind: "new", type: "study", id: q.id, label: q.question, details: q.answer });
      continue;
    }
    const keys = ["question", "subtopic", "level", "answer", "aliases", "exactAliases", "exactOnly", "nearMisses", "explanation"] as const;
    const changes = keys.filter((k) => JSON.stringify(c[k]) !== JSON.stringify(q[k]));
    lines.push({ kind: changes.length ? "changed" : "same", type: "study", id: q.id, label: q.question, details: changes.join(", ") });
  }
  return lines;
}

export async function applyImport(prompts: ImportPrompt[], study: ImportStudy[]) {
  const db = adminDb();
  for (const p of prompts) {
    const { data: existing } = await db.from("prompts").select("id").eq("content_id", p.id).maybeSingle();
    const row = {
      content_id: p.id,
      text: p.text,
      theme: p.subtopic[0],
      subtopic: p.subtopic,
      level: p.level,
      reviewed: p.reviewed,
      ...(p.active !== undefined ? { active: p.active } : {}),
    };
    const promptId = existing
      ? (await db.from("prompts").update(row).eq("id", existing.id), existing.id)
      : (await db.from("prompts").insert(row).select("id").single()).data!.id;

    const answers = p.answers.map((a) => ({
      prompt_id: promptId,
      slug: answerSlug(a.canonical),
      canonical: a.canonical,
      aliases: a.aliases,
      exact_aliases: a.exactAliases,
      exact_only: a.exactOnly,
      prior_popularity: a.prior,
      note: a.note ?? null,
    }));
    await db.from("prompt_answers").upsert(answers, { onConflict: "prompt_id,slug" });
    const slugs = answers.map((a) => `"${a.slug}"`).join(",");
    await db.from("prompt_answers").delete().eq("prompt_id", promptId).not("slug", "in", `(${slugs})`);
    await db.from("prompt_near_misses").delete().eq("prompt_id", promptId);
    if (p.nearMisses.length) {
      await db.from("prompt_near_misses").insert([...new Set(p.nearMisses)].map((text) => ({ prompt_id: promptId, text })));
    }
  }

  if (study.length) {
    await db.from("study_questions").upsert(
      study.map((q) => ({
        content_id: q.id,
        question: q.question,
        theme: q.subtopic[0],
        subtopic: q.subtopic,
        level: q.level,
        answer_canonical: q.answer,
        aliases: q.aliases,
        exact_aliases: q.exactAliases,
        exact_only: q.exactOnly,
        near_misses: q.nearMisses,
        explanation: q.explanation,
        reviewed: q.reviewed,
        ...(q.active !== undefined ? { active: q.active } : {}),
      })),
      { onConflict: "content_id" },
    );
  }
}
