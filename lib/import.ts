import { z } from "zod";
import { PromptSchema, StudyQuestionSchema } from "@/content/schema";

export const ImportPromptSchema = PromptSchema.extend({ active: z.boolean().optional() });
export const ImportStudySchema = StudyQuestionSchema.extend({ active: z.boolean().optional() });
export type ImportPrompt = z.infer<typeof ImportPromptSchema>;
export type ImportStudy = z.infer<typeof ImportStudySchema>;

export interface ParsedImport {
  prompts: ImportPrompt[];
  study: ImportStudy[];
  errors: string[];
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

const list = (v: string | undefined) =>
  (v ?? "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);

function slugId(prefix: string, text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `${prefix}-${h.toString(36)}`;
}

function collect<T>(schema: z.ZodType<T>, items: unknown[], label: string, out: T[], errors: string[]) {
  items.forEach((item, i) => {
    const r = schema.safeParse(item);
    if (r.success) out.push(r.data);
    else {
      const id = (item as { id?: string })?.id ?? `#${i + 1}`;
      errors.push(`${label} ${id}: ${r.error.issues.map((x) => `${x.path.join(".") || "item"} ${x.message}`).join("; ")}`);
    }
  });
}

function fromJson(data: unknown): ParsedImport {
  const res: ParsedImport = { prompts: [], study: [], errors: [] };
  const obj = data as Record<string, unknown>;
  let prompts: unknown[] = [];
  let study: unknown[] = [];
  if (Array.isArray(data)) {
    for (const item of data) {
      if (item && typeof item === "object" && "answers" in item) prompts.push(item);
      else study.push(item);
    }
  } else if (obj && typeof obj === "object") {
    if (Array.isArray(obj.prompts)) prompts = obj.prompts;
    if (Array.isArray(obj.study)) study = obj.study;
    if (Array.isArray(obj.questions)) study = obj.questions;
  }
  if (!prompts.length && !study.length) res.errors.push("No prompts or study questions found in the JSON.");
  collect(ImportPromptSchema, prompts, "Prompt", res.prompts, res.errors);
  collect(ImportStudySchema, study, "Study question", res.study, res.errors);
  return res;
}

function fromCsv(text: string): ParsedImport {
  const res: ParsedImport = { prompts: [], study: [], errors: [] };
  const rows = parseCsv(text);
  if (rows.length < 2) {
    res.errors.push("The CSV needs a header row and at least one data row.");
    return res;
  }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const records = rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])));

  if (header.includes("question") && header.includes("answer")) {
    collect(
      ImportStudySchema,
      records.map((r) => ({
        id: r.id || slugId("s", r.question),
        question: r.question,
        subtopic: r.subtopic,
        level: r.level?.toUpperCase(),
        answer: r.answer,
        aliases: list(r.aliases),
        exactAliases: list(r.exact_aliases),
        nearMisses: list(r.near_misses),
        explanation: r.explanation,
        reviewed: true,
      })),
      "Study question",
      res.study,
      res.errors,
    );
  } else if (header.includes("prompt") && header.includes("canonical")) {
    const grouped = new Map<string, { id: string; text: string; subtopic: string; level: string; answers: unknown[]; nearMisses: Set<string> }>();
    for (const r of records) {
      const id = r.prompt_id || slugId("p", r.prompt);
      const g = grouped.get(id) ?? { id, text: r.prompt, subtopic: r.subtopic, level: r.level?.toUpperCase(), answers: [], nearMisses: new Set<string>() };
      g.answers.push({
        canonical: r.canonical,
        aliases: list(r.aliases),
        exactAliases: list(r.exact_aliases),
        prior: Number(r.prior || 2),
        note: r.note || undefined,
      });
      for (const nm of list(r.near_misses)) g.nearMisses.add(nm);
      grouped.set(id, g);
    }
    collect(
      ImportPromptSchema,
      [...grouped.values()].map((g) => ({ ...g, nearMisses: [...g.nearMisses], reviewed: true })),
      "Prompt",
      res.prompts,
      res.errors,
    );
  } else {
    res.errors.push(
      'Unrecognised CSV header. Study CSVs need "question" and "answer" columns; prompt CSVs need "prompt" and "canonical".',
    );
  }
  return res;
}

export function parseImport(text: string): ParsedImport {
  const trimmed = text.trim();
  if (!trimmed) return { prompts: [], study: [], errors: ["Nothing to import."] };
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return fromJson(JSON.parse(trimmed));
    } catch (e) {
      return { prompts: [], study: [], errors: [`Invalid JSON: ${(e as Error).message}`] };
    }
  }
  return fromCsv(trimmed);
}
