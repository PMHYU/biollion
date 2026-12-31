"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/admin";
import { applyImport, diffImport, type DiffLine } from "@/lib/content-io";
import { parseImport } from "@/lib/import";

export interface PreviewResult {
  errors: string[];
  lines: DiffLine[];
  counts: { new: number; changed: number; same: number };
  payload: string;
}

const MAX_BYTES = 5_000_000;

export async function previewImport(text: string): Promise<PreviewResult> {
  await requireAdminAction();
  if (text.length > MAX_BYTES) return { errors: ["File is too large (5 MB max)."], lines: [], counts: { new: 0, changed: 0, same: 0 }, payload: "" };
  const parsed = parseImport(text);
  const lines = parsed.prompts.length || parsed.study.length ? await diffImport(parsed.prompts, parsed.study) : [];
  return {
    errors: parsed.errors,
    lines,
    counts: {
      new: lines.filter((l) => l.kind === "new").length,
      changed: lines.filter((l) => l.kind === "changed").length,
      same: lines.filter((l) => l.kind === "same").length,
    },
    payload: JSON.stringify({ prompts: parsed.prompts, study: parsed.study }),
  };
}

export async function confirmImport(payload: string): Promise<{ ok: true; prompts: number; study: number } | { ok: false; error: string }> {
  await requireAdminAction();
  const parsed = parseImport(payload);
  if (parsed.errors.length) return { ok: false, error: parsed.errors[0] };
  await applyImport(parsed.prompts, parsed.study);
  revalidatePath("/admin", "layout");
  return { ok: true, prompts: parsed.prompts.length, study: parsed.study.length };
}
