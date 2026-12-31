import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import { PromptFileSchema, StudyFileSchema, type PromptFile, type StudyFile } from "./schema";

export const CONTENT_DIR = join(process.cwd(), "content");

export interface ParseProblem {
  file: string;
  path: string;
  message: string;
}

export interface LoadedContent {
  promptFiles: { file: string; data: PromptFile }[];
  studyFiles: { file: string; data: StudyFile }[];
  problems: ParseProblem[];
}

function parseFile<T>(file: string, schema: z.ZodType<T>, problems: ParseProblem[]): T | null {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(join(CONTENT_DIR, file), "utf8"));
  } catch (e) {
    problems.push({ file, path: "", message: `invalid JSON: ${(e as Error).message}` });
    return null;
  }
  const r = schema.safeParse(json);
  if (!r.success) {
    for (const issue of r.error.issues) {
      problems.push({ file, path: issue.path.join("."), message: issue.message });
    }
    return null;
  }
  return r.data;
}

export function loadContent(): LoadedContent {
  const files = readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".json")).sort();
  const problems: ParseProblem[] = [];
  const promptFiles: LoadedContent["promptFiles"] = [];
  const studyFiles: LoadedContent["studyFiles"] = [];
  for (const file of files) {
    if (file.startsWith("prompts.")) {
      const data = parseFile(file, PromptFileSchema, problems);
      if (data) promptFiles.push({ file, data });
    } else if (file.startsWith("study.")) {
      const data = parseFile(file, StudyFileSchema, problems);
      if (data) studyFiles.push({ file, data });
    }
  }
  return { promptFiles, studyFiles, problems };
}
