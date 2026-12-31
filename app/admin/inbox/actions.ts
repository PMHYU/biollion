"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { answerSlug } from "@/content/schema";
import { requireAdminAction } from "@/lib/admin";
import { EXACT_ONLY_MAX_LENGTH, normalize } from "@/lib/matching";
import { rescorePromptOnDate } from "@/lib/rescore";
import { adminDb } from "@/lib/supabase/admin";

const Dates = z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(60);

function done(msg: string, tone: "msg" | "err" = "msg"): never {
  revalidatePath("/admin/inbox");
  redirect(`/admin/inbox?${tone}=${encodeURIComponent(msg)}`);
}

async function rescoreAll(promptId: string, dates: string[]) {
  let changed = 0;
  let accepted = 0;
  for (const d of dates) {
    const r = await rescorePromptOnDate(promptId, d);
    changed += r.changed;
    accepted += r.newlyAccepted;
  }
  return { changed, accepted };
}

async function formsTaken(promptId: string) {
  const { data } = await adminDb().from("prompt_answers").select("id, canonical, aliases, exact_aliases").eq("prompt_id", promptId);
  const taken = new Map<string, string>();
  for (const a of data ?? []) for (const f of [a.canonical, ...a.aliases, ...a.exact_aliases]) taken.set(normalize(f), a.canonical);
  return { answers: data ?? [], taken };
}

export async function addAsAnswer(promptId: string, rawText: string, datesJson: string, fd: FormData) {
  await requireAdminAction();
  const canonical = String(fd.get("canonical") ?? rawText).trim();
  const prior = z.coerce.number().int().min(1).max(5).catch(2).parse(fd.get("prior"));
  if (!canonical) done("Give the answer a name.", "err");
  const { taken } = await formsTaken(promptId);
  const clash = taken.get(normalize(canonical)) ?? taken.get(normalize(rawText));
  if (clash) done(`"${canonical}" is already accepted as "${clash}".`, "err");

  const aliases = normalize(rawText) !== normalize(canonical) ? [rawText.trim()] : [];
  const short = (s: string) => normalize(s).replace(/ /g, "").length <= EXACT_ONLY_MAX_LENGTH;
  const { error } = await adminDb()
    .from("prompt_answers")
    .insert({
      prompt_id: promptId,
      slug: answerSlug(canonical),
      canonical,
      aliases: aliases.filter((a) => !short(a)),
      exact_aliases: aliases.filter(short),
      prior_popularity: prior,
    });
  if (error) done(error.message, "err");
  const r = await rescoreAll(promptId, Dates.parse(JSON.parse(datesJson)));
  done(`Added "${canonical}". Re-scored: ${r.accepted} answers newly accepted, ${r.changed} dives changed.`);
}

export async function addAsAlias(promptId: string, rawText: string, datesJson: string, fd: FormData) {
  await requireAdminAction();
  const answerId = z.uuid().safeParse(fd.get("answer_id"));
  if (!answerId.success) done("Choose which answer it's an alias of.", "err");
  const { answers, taken } = await formsTaken(promptId);
  const clash = taken.get(normalize(rawText));
  if (clash) done(`"${rawText}" already matches "${clash}". Try re-scoring instead.`, "err");
  const target = answers.find((a) => a.id === answerId.data);
  if (!target) done("That answer no longer exists.", "err");

  const isShort = normalize(rawText).replace(/ /g, "").length <= EXACT_ONLY_MAX_LENGTH;
  await adminDb()
    .from("prompt_answers")
    .update(
      isShort
        ? { exact_aliases: [...target!.exact_aliases, rawText.trim()] }
        : { aliases: [...target!.aliases, rawText.trim()] },
    )
    .eq("id", target!.id);
  const r = await rescoreAll(promptId, Dates.parse(JSON.parse(datesJson)));
  done(`"${rawText}" now counts as "${target!.canonical}". Re-scored: ${r.accepted} newly accepted, ${r.changed} dives changed.`);
}

export async function dismissText(promptId: string, textKey: string) {
  await requireAdminAction();
  await adminDb().from("inbox_dismissed").upsert({ prompt_id: promptId, text_key: textKey });
  done("Dismissed.");
}

export async function rescoreDates(promptId: string, datesJson: string) {
  await requireAdminAction();
  const r = await rescoreAll(promptId, Dates.parse(JSON.parse(datesJson)));
  done(`Re-scored: ${r.accepted} newly accepted, ${r.changed} dives changed.`);
}
