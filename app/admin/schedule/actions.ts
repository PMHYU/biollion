"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminAction } from "@/lib/admin";
import { adminDb } from "@/lib/supabase/admin";
import { PROMPTS_PER_DAY } from "@/lib/tiers";
import { appToday } from "@/lib/time";

const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

async function assertEditable(date: string) {
  const today = appToday();
  if (date < today) throw new Error("Past days can't be changed");
  if (date === today) {
    const { count } = await adminDb().from("daily_runs").select("*", { count: "exact", head: true }).eq("date", date);
    if (count) throw new Error("Players have already started today's dive");
  }
}

export async function saveSchedule(rawDate: string, idsJson: string) {
  await requireAdminAction();
  const date = DateStr.parse(rawDate);
  const ids = z.array(z.uuid()).length(PROMPTS_PER_DAY).parse(JSON.parse(idsJson));
  if (new Set(ids).size !== ids.length) throw new Error("Pick 7 different prompts");
  await assertEditable(date);
  const { data } = await adminDb().from("prompts").select("id").in("id", ids).eq("active", true);
  if ((data ?? []).length !== PROMPTS_PER_DAY) throw new Error("Some prompts are missing or inactive");
  await adminDb().from("daily_sets").upsert({ date, prompt_ids: ids, auto_picked: false }, { onConflict: "date" });
  revalidatePath("/admin/schedule");
  redirect(`/admin/schedule?msg=${encodeURIComponent(`Saved the set for ${date}.`)}`);
}

export async function clearSchedule(rawDate: string) {
  await requireAdminAction();
  const date = DateStr.parse(rawDate);
  await assertEditable(date);
  await adminDb().from("daily_sets").delete().eq("date", date);
  revalidatePath("/admin/schedule");
  redirect(`/admin/schedule?msg=${encodeURIComponent(`${date} will be auto-picked.`)}`);
}
