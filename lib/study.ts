import { z } from "zod";
import type { Theme } from "@/content/syllabus";
import { SUBTOPIC_BY_CODE } from "@/content/syllabus";

export const StudyFiltersSchema = z.object({
  themes: z.array(z.enum(["A", "B", "C", "D"])).min(1).max(4),
  subtopic: z
    .string()
    .refine((c) => SUBTOPIC_BY_CODE.has(c))
    .optional(),
  level: z.enum(["SL", "HL"]),
  wrongOnly: z.boolean(),
});
export type StudyFilters = z.infer<typeof StudyFiltersSchema>;

export const STUDY_TIMER_OPTIONS = [0, 40] as const;
export type StudyTimer = (typeof STUDY_TIMER_OPTIONS)[number];

export interface PublicQuestion {
  id: string;
  question: string;
  subtopic: string;
  level: "SL" | "HL";
}

export interface StudyCheckResult {
  correct: boolean;
  wasFuzzy: boolean;
  canonical: string;
  explanation: string;
  subtopic: string;
}

export const ALL_THEMES: Theme[] = ["A", "B", "C", "D"];

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseStudyParams(sp: Params): { filters: StudyFilters; timer: StudyTimer } {
  const themes = (one(sp.themes) ?? "ABCD")
    .toUpperCase()
    .split("")
    .filter((t): t is Theme => (ALL_THEMES as string[]).includes(t));
  const sub = one(sp.sub);
  const filters: StudyFilters = {
    themes: themes.length ? [...new Set(themes)] : ALL_THEMES,
    subtopic: sub && SUBTOPIC_BY_CODE.has(sub) ? sub : undefined,
    level: one(sp.level) === "SL" ? "SL" : "HL",
    wrongOnly: one(sp.wrong) === "1",
  };
  if (filters.subtopic) filters.themes = [filters.subtopic[0] as Theme];
  const timer = one(sp.timer) === "40" ? 40 : 0;
  return { filters, timer };
}

export function studyQuery(filters: StudyFilters, timer: StudyTimer): string {
  const q = new URLSearchParams();
  q.set("themes", filters.themes.join(""));
  if (filters.subtopic) q.set("sub", filters.subtopic);
  q.set("level", filters.level);
  if (filters.wrongOnly) q.set("wrong", "1");
  if (timer) q.set("timer", String(timer));
  return q.toString();
}

export const STUDY_METRES_PER_CORRECT = 100;
