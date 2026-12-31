"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { SUBTOPIC_BY_CODE } from "@/content/syllabus";
import { newContentId, requireAdminAction, splitList } from "@/lib/admin";
import { matchSingle } from "@/lib/matching";
import { adminDb } from "@/lib/supabase/admin";

const Fields = z.object({
  question: z.string().trim().min(5).max(400),
  subtopic: z.string().refine((c) => SUBTOPIC_BY_CODE.has(c), "Unknown subtopic"),
  level: z.enum(["SL", "HL"]),
  answer: z.string().trim().min(1).max(120),
  explanation: z.string().trim().min(5).max(600),
});

function parse(fd: FormData) {
  const base = Fields.safeParse({
    question: fd.get("question"),
    subtopic: fd.get("subtopic"),
    level: fd.get("level"),
    answer: fd.get("answer"),
    explanation: fd.get("explanation"),
  });
  if (!base.success) return { error: base.error.issues[0].message } as const;
  const row = {
    question: base.data.question,
    subtopic: base.data.subtopic,
    theme: base.data.subtopic[0],
    level: base.data.level,
    answer_canonical: base.data.answer,
    aliases: splitList(fd.get("aliases")),
    exact_aliases: splitList(fd.get("exact_aliases")),
    exact_only: fd.get("exact_only") === "on",
    near_misses: splitList(fd.get("near_misses")),
    explanation: base.data.explanation,
    active: fd.get("active") === "on",
    reviewed: fd.get("reviewed") === "on",
  };
  const accepted = row.near_misses.find(
    (nm) =>
      matchSingle(nm, { canonical: row.answer_canonical, aliases: row.aliases, exactAliases: row.exact_aliases }, { lexicon: [] })
        .reason === "exact",
  );
  if (accepted) return { error: `"${accepted}" is both a near-miss and an accepted answer.` } as const;
  return { row } as const;
}

export async function createStudyQuestion(fd: FormData) {
  await requireAdminAction();
  const p = parse(fd);
  if ("error" in p) redirect(`/admin/study/new?err=${encodeURIComponent(p.error!)}`);
  const { data, error } = await adminDb()
    .from("study_questions")
    .insert({ ...p.row, content_id: newContentId("s") })
    .select("id")
    .single();
  if (error) redirect(`/admin/study/new?err=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin/study");
  redirect(`/admin/study/${data.id}?msg=Created.`);
}

export async function updateStudyQuestion(id: string, fd: FormData) {
  await requireAdminAction();
  const p = parse(fd);
  if ("error" in p) redirect(`/admin/study/${id}?err=${encodeURIComponent(p.error!)}`);
  await adminDb().from("study_questions").update(p.row!).eq("id", id);
  revalidatePath("/admin/study");
  redirect(`/admin/study/${id}?msg=Saved.`);
}

export async function deleteStudyQuestion(id: string) {
  await requireAdminAction();
  await adminDb().from("study_questions").delete().eq("id", id);
  revalidatePath("/admin/study");
  redirect(`/admin/study?msg=${encodeURIComponent("Question deleted (and its attempt history).")}`);
}

export async function markReviewed(id: string, reviewed: boolean) {
  await requireAdminAction();
  await adminDb().from("study_questions").update({ reviewed }).eq("id", id);
  revalidatePath("/admin/study");
}
