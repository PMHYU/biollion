import { z } from "zod";
import { SUBTOPIC_BY_CODE } from "./syllabus";

export const ThemeSchema = z.enum(["A", "B", "C", "D"]);
export const LevelSchema = z.enum(["SL", "HL"]);

const Text = z.string().trim().min(1);
const Id = z.string().regex(/^[A-Za-z0-9.\-]+$/, "ids may only contain letters, digits, dots and dashes");
const SubtopicCode = z.string().refine((c) => SUBTOPIC_BY_CODE.has(c), { message: "unknown subtopic code" });

export const PromptAnswerSchema = z
  .object({
    canonical: Text,
    aliases: z.array(Text).default([]),
    exactAliases: z.array(Text).default([]),
    exactOnly: z.boolean().default(false),
    prior: z.number().int().min(1).max(5),
    note: z.string().optional(),
  })
  .strict();

export const PromptSchema = z
  .object({
    id: Id,
    text: Text,
    subtopic: SubtopicCode,
    level: LevelSchema,
    reviewed: z.boolean().default(false),
    answers: z.array(PromptAnswerSchema).min(1),
    nearMisses: z.array(Text).default([]),
  })
  .strict();

export const PromptFileSchema = z
  .object({ theme: ThemeSchema, prompts: z.array(PromptSchema) })
  .strict()
  .superRefine((file, ctx) => {
    file.prompts.forEach((p, i) => {
      if (p.subtopic[0] !== file.theme)
        ctx.addIssue({ code: "custom", path: ["prompts", i, "subtopic"], message: `subtopic ${p.subtopic} is not in theme ${file.theme}` });
    });
  });

export const StudyQuestionSchema = z
  .object({
    id: Id,
    question: Text,
    subtopic: SubtopicCode,
    level: LevelSchema,
    answer: Text,
    aliases: z.array(Text).default([]),
    exactAliases: z.array(Text).default([]),
    exactOnly: z.boolean().default(false),
    nearMisses: z.array(Text).default([]),
    explanation: Text.max(600),
    reviewed: z.boolean().default(false),
  })
  .strict();

export const StudyFileSchema = z
  .object({ theme: ThemeSchema, questions: z.array(StudyQuestionSchema) })
  .strict()
  .superRefine((file, ctx) => {
    file.questions.forEach((q, i) => {
      if (q.subtopic[0] !== file.theme)
        ctx.addIssue({ code: "custom", path: ["questions", i, "subtopic"], message: `subtopic ${q.subtopic} is not in theme ${file.theme}` });
    });
  });

export type PromptAnswer = z.infer<typeof PromptAnswerSchema>;
export type Prompt = z.infer<typeof PromptSchema>;
export type PromptFile = z.infer<typeof PromptFileSchema>;
export type StudyQuestion = z.infer<typeof StudyQuestionSchema>;
export type StudyFile = z.infer<typeof StudyFileSchema>;

export const answerSlug = (canonical: string) =>
  canonical
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
