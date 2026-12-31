import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SUBTOPIC_BY_CODE } from "@/content/syllabus";
import { parseImport } from "@/lib/import";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run check:questions -- <file.json>");
  process.exit(1);
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const contentIds = new Set<string>();
const contentQuestions = new Map<string, string>();
for (const f of readdirSync("content").filter((n) => /^study\..*\.json$/.test(n))) {
  const data = JSON.parse(readFileSync(join("content", f), "utf8")) as { questions: { id: string; question: string }[] };
  for (const q of data.questions) {
    contentIds.add(q.id);
    contentQuestions.set(key(q.question), q.id);
  }
}

const parsed = parseImport(readFileSync(file, "utf8"));
const problems = [...parsed.errors];
if (parsed.prompts.length) problems.push(`File has ${parsed.prompts.length} Daily prompts; expected study questions only.`);

const ids = new Set<string>();
const seen = new Map<string, string>();
const perSubtopic = new Map<string, number>();
for (const q of parsed.study) {
  if (ids.has(q.id)) problems.push(`${q.id}: id used twice in this file`);
  if (contentIds.has(q.id)) problems.push(`${q.id}: id already used in content/`);
  ids.add(q.id);
  if (SUBTOPIC_BY_CODE.get(q.subtopic)?.hlOnly && q.level !== "HL") problems.push(`${q.id}: ${q.subtopic} is HL only, so level must be HL`);
  const k = key(q.question);
  if (seen.has(k)) problems.push(`${q.id}: same question as ${seen.get(k)}`);
  if (contentQuestions.has(k)) problems.push(`${q.id}: same question as ${contentQuestions.get(k)} in content/`);
  seen.set(k, q.id);
  if (!q.question.trim().endsWith("?")) problems.push(`${q.id}: question should end with "?"`);
  if (q.answer.split(/\s+/).length > 5) problems.push(`${q.id}: answer "${q.answer}" is long for a typed answer`);
  perSubtopic.set(q.subtopic, (perSubtopic.get(q.subtopic) ?? 0) + 1);
}

console.log(`${parsed.study.length} study questions in ${file}`);
console.log(
  [...perSubtopic]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([s, n]) => `  ${s} ${SUBTOPIC_BY_CODE.get(s)?.title ?? "?"}: ${n}`)
    .join("\n"),
);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log("\nOK: ready to upload in Admin → Import.");
