import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { getRun } from "@/lib/daily-server";
import { adminDb } from "@/lib/supabase/admin";
import { appToday, diveNumber } from "@/lib/time";
import { DailyGame } from "./DailyGame";

export const metadata: Metadata = { title: `Daily dive · ${APP_NAME}` };
export const dynamic = "force-dynamic";

export default async function DailyPage() {
  const profile = await requireProfile("/daily");
  const date = appToday();
  const existing = await getRun(profile.id, date);
  if (existing?.run.finished_at) redirect("/daily/results");

  const { data: owned } = await adminDb().from("user_creatures").select("creature_id").eq("user_id", profile.id);

  return (
    <DailyGame
      diveNumber={diveNumber(date)}
      resuming={Boolean(existing)}
      specimens={(owned ?? []).map((o) => o.creature_id as string)}
    />
  );
}
