"use server";

import { z } from "zod";
import { requireProfileForAction } from "@/lib/auth";
import { matchSingle } from "@/lib/matching";
import { StudyFiltersSchema, type PublicQuestion, type StudyCheckResult, type StudyFilters } from "@/lib/study";
import { adminDb } from "@/lib/supabase/admin";

async function wrongQuestionIds(userId: string): Promise<Set<string>> {
  const { data } = await adminDb()
    .from("study_attempts")
    .select("question_id, correct")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5000);
  const latest = new Map<string, boolean>();
  for (const row of data ?? []) if (!latest.has(row.question_id)) latest.set(row.question_id, row.correct);
  return new Set([...latest].filter(([, correct]) => !correct).map(([id]) => id));
}

export async function nextStudyQuestion(
  rawFilters: StudyFilters,
  rawExclude: string[],
): Promise<{ question: PublicQuestion | null; poolSize: number }> {
  const profile = await requireProfileForAction();
  const filters = StudyFiltersSchema.parse(rawFilters);
  const exclude = new Set(z.array(z.uuid()).max(1000).parse(rawExclude));

  let query = adminDb()
    .from("study_questions")
    .select("id, question, subtopic, level")
    .eq("active", true)
    .in("theme", filters.themes);
  if (filters.subtopic) query = query.eq("subtopic", filters.subtopic);
  if (filters.level === "SL") query = query.eq("level", "SL");
  const { data, error } = await query;
  if (error) throw new Error("Couldn't load questions");

  let pool = (data ?? []) as PublicQuestion[];
  if (filters.wrongOnly) {
    const wrong = await wrongQuestionIds(profile.id);
    pool = pool.filter((q) => wrong.has(q.id));
  }
  const remaining = pool.filter((q) => !exclude.has(q.id));
  const question = remaining.length ? remaining[Math.floor(Math.random() * remaining.length)] : null;
  return { question, poolSize: pool.length };
}

const CheckInput = z.object({
  questionId: z.uuid(),
  text: z.string().max(120),
  timedOut: z.boolean(),
});

export async function checkStudyAnswer(questionId: string, text: string, timedOut: boolean): Promise<StudyCheckResult> {
  const profile = await requireProfileForAction();
  const input = CheckInput.parse({ questionId, text, timedOut });
  const db = adminDb();

  const { data: q, error } = await db
    .from("study_questions")
    .select("id, subtopic, answer_canonical, aliases, exact_aliases, exact_only, near_misses, explanation")
    .eq("id", input.questionId)
    .eq("active", true)
    .single();
  if (error || !q) throw new Error("Question not found");

  const result = input.timedOut
    ? { matched: false, wasFuzzy: false }
    : matchSingle(
        input.text,
        {
          id: q.id,
          canonical: q.answer_canonical,
          aliases: q.aliases,
          exactAliases: q.exact_aliases,
          exactOnly: q.exact_only,
        },
        { nearMisses: q.near_misses },
      );

  await db.from("study_attempts").insert({
    user_id: profile.id,
    question_id: q.id,
    raw_text: input.text.trim(),
    correct: result.matched,
    timed_out: input.timedOut,
  });

  return {
    correct: result.matched,
    wasFuzzy: result.wasFuzzy,
    canonical: q.answer_canonical,
    explanation: q.explanation,
    subtopic: q.subtopic,
  };
}
