import { loadContent } from "../content/load";
import { answerSlug, type Prompt, type StudyQuestion } from "../content/schema";
import { SUBTOPICS, SUBTOPIC_BY_CODE, THEMES, type Theme } from "../content/syllabus";
import { EXACT_ONLY_MAX_LENGTH, damerauLevenshtein, normalize } from "../lib/matching";

const MIN_ANSWERS = 10;
const TARGET_ANSWERS = 15;
const MIN_STUDY_PER_SUBTOPIC = 8;

type Severity = "error" | "warning" | "info";
const issues: { severity: Severity; where: string; message: string }[] = [];
const report = (severity: Severity, where: string, message: string) => issues.push({ severity, where, message });

const compactLen = (s: string) => normalize(s).replace(/ /g, "").length;

function checkForms(
  where: string,
  answers: { label: string; canonical: string; aliases: string[]; exactAliases: string[]; exactOnly: boolean }[],
  nearMisses: string[],
) {
  const owner = new Map<string, string>();
  for (const a of answers) {
    const seen = new Set<string>();
    for (const form of [a.canonical, ...a.aliases, ...a.exactAliases]) {
      const key = normalize(form);
      if (!key) {
        report("error", where, `"${form}" (${a.label}) normalises to nothing`);
        continue;
      }
      const literal = form.trim().toLowerCase();
      if (seen.has(literal)) report("warning", where, `duplicate alias "${form}" in ${a.label}`);
      seen.add(literal);
      const prev = owner.get(key);
      if (prev && prev !== a.label) report("error", where, `"${form}" is accepted for both ${prev} and ${a.label}`);
      owner.set(key, a.label);
    }
    if (!a.exactOnly) {
      for (const form of a.aliases) {
        const looksLikeAbbrev = /^[A-Z0-9+\-' ]+$/.test(form) && /[A-Z]{2}/.test(form);
        if (looksLikeAbbrev && compactLen(form) > EXACT_ONLY_MAX_LENGTH)
          report("warning", where, `"${form}" (${a.label}) looks like an abbreviation: move it to exactAliases`);
      }
    }
  }
  for (const nm of nearMisses) {
    const k = normalize(nm);
    if (owner.has(k)) report("error", where, `near-miss "${nm}" is also an accepted answer (${owner.get(k)})`);
  }
}

function checkPrompt(p: Prompt, file: string) {
  const where = `${file} ${p.id} "${p.text}"`;
  const sub = SUBTOPIC_BY_CODE.get(p.subtopic)!;
  if (sub.hlOnly && p.level !== "HL") report("error", where, `${p.subtopic} is HL-only but the prompt is tagged ${p.level}`);
  if (p.answers.length < MIN_ANSWERS) report("warning", where, `only ${p.answers.length} answers (minimum ${MIN_ANSWERS})`);

  const slugs = new Set<string>();
  for (const a of p.answers) {
    const slug = answerSlug(a.canonical);
    if (slugs.has(slug)) report("error", where, `two answers share the slug "${slug}"`);
    slugs.add(slug);
  }
  checkForms(
    where,
    p.answers.map((a) => ({ ...a, label: a.canonical })),
    p.nearMisses,
  );

  const keyed = p.answers.map((a) => ({
    a,
    keys: [a.canonical, ...a.aliases].map(normalize).filter((k) => k.replace(/ /g, "").length > EXACT_ONLY_MAX_LENGTH),
  }));
  for (let i = 0; i < keyed.length; i++) {
    for (let j = i + 1; j < keyed.length; j++) {
      const hit = keyed[i].keys.find((ki) => keyed[j].keys.some((kj) => damerauLevenshtein(ki, kj, 1) <= 1));
      if (hit) report("info", where, `"${keyed[i].a.canonical}" and "${keyed[j].a.canonical}" have forms one edit apart (typos between them will be rejected)`);
    }
  }
}

function checkStudy(q: StudyQuestion, file: string) {
  const where = `${file} ${q.id}`;
  const sub = SUBTOPIC_BY_CODE.get(q.subtopic)!;
  if (sub.hlOnly && q.level !== "HL") report("error", where, `${q.subtopic} is HL-only but the question is tagged ${q.level}`);
  if (!q.question.trim().endsWith("?")) report("warning", where, "question should end with '?'");
  const sentences = q.explanation.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean).length;
  if (sentences > 3) report("warning", where, `explanation has ${sentences} sentences (aim for 1–3)`);
  if (q.answer.split(/\s+/).length > 4) report("warning", where, `answer "${q.answer}" is a long phrase`);
  checkForms(where, [{ ...q, canonical: q.answer, label: q.answer }], q.nearMisses);
}

const { promptFiles, studyFiles, problems } = loadContent();
for (const p of problems) report("error", `${p.file} ${p.path}`, p.message);

const promptIds = new Set<string>();
const promptTexts = new Set<string>();
const prompts: Prompt[] = [];
for (const { file, data } of promptFiles) {
  for (const p of data.prompts) {
    if (promptIds.has(p.id)) report("error", file, `duplicate prompt id ${p.id}`);
    promptIds.add(p.id);
    const tkey = normalize(p.text);
    if (promptTexts.has(tkey)) report("error", file, `duplicate prompt text "${p.text}"`);
    promptTexts.add(tkey);
    checkPrompt(p, file);
    prompts.push(p);
  }
}

const studyIds = new Set<string>();
const studyTexts = new Set<string>();
const questions: StudyQuestion[] = [];
for (const { file, data } of studyFiles) {
  for (const q of data.questions) {
    if (studyIds.has(q.id)) report("error", file, `duplicate study id ${q.id}`);
    studyIds.add(q.id);
    const tkey = normalize(q.question);
    if (studyTexts.has(tkey)) report("error", file, `duplicate question "${q.question}"`);
    studyTexts.add(tkey);
    checkStudy(q, file);
    questions.push(q);
  }
}

const perSub = new Map<string, number>();
for (const q of questions) perSub.set(q.subtopic, (perSub.get(q.subtopic) ?? 0) + 1);
for (const s of SUBTOPICS) {
  const n = perSub.get(s.code) ?? 0;
  if (n < MIN_STUDY_PER_SUBTOPIC) report("warning", `study ${s.code}`, `${s.title}: only ${n} questions (minimum ${MIN_STUDY_PER_SUBTOPIC})`);
}

const pad = (s: string | number, n: number) => String(s).padEnd(n);
const line = "─".repeat(64);

console.log(`\n${line}\n CONTENT REPORT\n${line}`);
console.log(`\n Rarity prompts: ${prompts.length}   Study questions: ${questions.length}\n`);
console.log(` ${pad("Theme", 34)}${pad("Prompts", 9)}${pad("SL/HL", 9)}${pad("Answers", 9)}${pad("Study", 7)}SL/HL`);
for (const th of Object.keys(THEMES) as Theme[]) {
  const ps = prompts.filter((p) => p.subtopic[0] === th);
  const qs = questions.filter((q) => q.subtopic[0] === th);
  const answers = ps.reduce((n, p) => n + p.answers.length, 0);
  console.log(
    ` ${pad(`${th}: ${THEMES[th]}`, 34)}${pad(ps.length, 9)}${pad(`${ps.filter((p) => p.level === "SL").length}/${ps.filter((p) => p.level === "HL").length}`, 9)}${pad(answers, 9)}${pad(qs.length, 7)}${qs.filter((q) => q.level === "SL").length}/${qs.filter((q) => q.level === "HL").length}`,
  );
}

const counts = prompts.map((p) => p.answers.length);
if (counts.length) {
  const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
  console.log(
    `\n Answers per prompt: min ${Math.min(...counts)}, avg ${avg.toFixed(1)}, max ${Math.max(...counts)}; ` +
      `${counts.filter((c) => c >= TARGET_ANSWERS).length}/${counts.length} reach the ${TARGET_ANSWERS}+ target`,
  );
}

console.log(`\n Study questions per subtopic:`);
const cells = SUBTOPICS.map((s) => `${pad(s.code, 5)}${pad(perSub.get(s.code) ?? 0, 3)}`);
for (let i = 0; i < cells.length; i += 6) console.log("  " + cells.slice(i, i + 6).join("  "));

const unreviewed = prompts.filter((p) => !p.reviewed).length + questions.filter((q) => !q.reviewed).length;
const errors = issues.filter((i) => i.severity === "error");
const warnings = issues.filter((i) => i.severity === "warning");
const infos = issues.filter((i) => i.severity === "info");

if (infos.length) {
  console.log(`
${line}
 NOTES (${infos.length}): answers one typo apart; typos between them are rejected
${line}`);
  for (const n of infos) console.log(` · ${n.where.split(" ")[1]}: ${n.message.split(" have forms")[0]}`);
}
if (warnings.length) {
  console.log(`\n${line}\n WARNINGS (${warnings.length})\n${line}`);
  for (const w of warnings) console.log(` ⚠ ${w.where}\n   ${w.message}`);
}
if (errors.length) {
  console.log(`\n${line}\n ERRORS (${errors.length})\n${line}`);
  for (const e of errors) console.log(` ✖ ${e.where}\n   ${e.message}`);
}

console.log(`\n${line}`);
console.log(` ${errors.length} errors, ${warnings.length} warnings, ${infos.length} notes`);
console.log(` Forms of ${EXACT_ONLY_MAX_LENGTH} characters or fewer are always exact-only (enforced by lib/matching.ts).`);
if (unreviewed) console.log(` ⚠ ${unreviewed} items are AI-generated and marked reviewed: false. Check them before class use.`);
console.log(line + "\n");

process.exit(errors.length ? 1 : 0);
