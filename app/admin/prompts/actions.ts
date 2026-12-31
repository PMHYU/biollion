"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { answerSlug } from "@/content/schema";
import { SUBTOPIC_BY_CODE } from "@/content/syllabus";
import { newContentId, requireAdminAction, splitList } from "@/lib/admin";
import { normalize } from "@/lib/matching";
import { rescorePromptOnDate } from "@/lib/rescore";
import { adminDb } from "@/lib/supabase/admin";

const back = (id: string, params: Record<string, string>) => {
  revalidatePath(`/admin/prompts/${id}`);
  revalidatePath("/admin/prompts");
  redirect(`/admin/prompts/${id}?${new URLSearchParams(params)}`);
};

const PromptFields = z.object({
  text: z.string().trim().min(3).max(200),
  subtopic: z.string().refine((c) => SUBTOPIC_BY_CODE.has(c), "Unknown subtopic"),
  level: z.enum(["SL", "HL"]),
});

function promptFromForm(fd: FormData) {
  return PromptFields.safeParse({ text: fd.get("text"), subtopic: fd.get("subtopic"), level: fd.get("level") });
}

export async function createPrompt(fd: FormData) {
  await requireAdminAction();
  const p = promptFromForm(fd);
  if (!p.success) redirect(`/admin/prompts/new?err=${encodeURIComponent(p.error.issues[0].message)}`);
  const { data, error } = await adminDb()
    .from("prompts")
    .insert({ ...p.data, theme: p.data.subtopic[0], content_id: newContentId("p"), reviewed: true })
    .select("id")
    .single();
  if (error) redirect(`/admin/prompts/new?err=${encodeURIComponent(error.message)}`);
  back(data.id, { msg: "Prompt created. Now add at least 10 answers." });
}

export async function updatePrompt(id: string, fd: FormData) {
  await requireAdminAction();
  const p = promptFromForm(fd);
  if (!p.success) back(id, { err: p.error.issues[0].message });
  await adminDb()
    .from("prompts")
    .update({
      ...p.data!,
      theme: p.data!.subtopic[0],
      active: fd.get("active") === "on",
      reviewed: fd.get("reviewed") === "on",
    })
    .eq("id", id);
  back(id, { msg: "Prompt saved." });
}

const AnswerFields = z.object({
  canonical: z.string().trim().min(1).max(120),
  prior: z.coerce.number().int().min(1).max(5),
  note: z.string().trim().max(300).optional(),
});

export async function saveAnswer(promptId: string, answerId: string | null, fd: FormData) {
  await requireAdminAction();
  const parsed = AnswerFields.safeParse({ canonical: fd.get("canonical"), prior: fd.get("prior"), note: fd.get("note") || undefined });
  if (!parsed.success) back(promptId, { err: parsed.error.issues[0].message });
  const { canonical, prior, note } = parsed.data!;
  const aliases = splitList(fd.get("aliases"));
  const exactAliases = splitList(fd.get("exact_aliases"));
  const db = adminDb();

  const { data: others } = await db
    .from("prompt_answers")
    .select("id, canonical, aliases, exact_aliases")
    .eq("prompt_id", promptId);
  const taken = new Map<string, string>();
  for (const o of others ?? []) {
    if (o.id === answerId) continue;
    for (const f of [o.canonical, ...o.aliases, ...o.exact_aliases]) taken.set(normalize(f), o.canonical);
  }
  for (const f of [canonical, ...aliases, ...exactAliases]) {
    const clash = taken.get(normalize(f));
    if (clash) back(promptId, { err: `"${f}" is already accepted for "${clash}".` });
  }

  const row = {
    prompt_id: promptId,
    slug: answerSlug(canonical),
    canonical,
    aliases,
    exact_aliases: exactAliases,
    exact_only: fd.get("exact_only") === "on",
    prior_popularity: prior,
    note: note ?? null,
  };
  const { error } = answerId
    ? await db.from("prompt_answers").update(row).eq("id", answerId)
    : await db.from("prompt_answers").insert(row);
  if (error) back(promptId, { err: error.message.includes("duplicate") ? "An answer with that name already exists." : error.message });
  back(promptId, { msg: answerId ? `Saved "${canonical}".` : `Added "${canonical}". Re-score a day if players already gave it.` });
}

export async function deleteAnswer(promptId: string, answerId: string) {
  await requireAdminAction();
  await adminDb().from("prompt_answers").delete().eq("id", answerId).eq("prompt_id", promptId);
  back(promptId, { msg: "Answer deleted. Past dives that used it now show no answer until you re-score." });
}

export async function saveNearMisses(promptId: string, fd: FormData) {
  await requireAdminAction();
  const items = [...new Set(splitList(fd.get("near_misses")))];
  const db = adminDb();
  await db.from("prompt_near_misses").delete().eq("prompt_id", promptId);
  if (items.length) await db.from("prompt_near_misses").insert(items.map((text) => ({ prompt_id: promptId, text })));
  back(promptId, { msg: `Saved ${items.length} near-misses.` });
}

export async function rescorePrompt(promptId: string, fd: FormData) {
  await requireAdminAction();
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(fd.get("date"));
  if (!date.success) back(promptId, { err: "Pick a date to re-score." });
  const r = await rescorePromptOnDate(promptId, date.data!);
  revalidatePath("/admin/inbox");
  back(promptId, {
    msg: r.items
      ? `Re-scored ${date.data}: ${r.items} dives checked, ${r.changed} changed, ${r.newlyAccepted} newly accepted.`
      : `Nobody played this prompt on ${date.data}.`,
  });
}
