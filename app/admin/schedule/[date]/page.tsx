import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice, Panel } from "@/components/admin/ui";
import { NO_REPEAT_DAYS, pickDailyPrompts } from "@/lib/daily-set";
import { adminDb } from "@/lib/supabase/admin";
import { addDays, appToday } from "@/lib/time";
import { clearSchedule, saveSchedule } from "../actions";
import { SchedulePicker } from "./SchedulePicker";

export default async function EditDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();
  const today = appToday();
  const db = adminDb();

  const [{ data: set }, { data: prompts }, { data: runs }, { data: recent }] = await Promise.all([
    db.from("daily_sets").select("prompt_ids, auto_picked").eq("date", date).maybeSingle(),
    db.from("prompts").select("id, text, theme, subtopic, level").eq("active", true).order("subtopic"),
    db.from("daily_runs").select("id").eq("date", date).limit(1),
    db.from("daily_sets").select("date, prompt_ids").gte("date", addDays(date, -NO_REPEAT_DAYS)).lt("date", date),
  ]);
  const used = new Set((recent ?? []).flatMap((r) => r.prompt_ids as string[]));
  const lastUsed = new Map<string, string>();
  for (const r of recent ?? []) for (const id of r.prompt_ids as string[]) if ((lastUsed.get(id) ?? "") < r.date) lastUsed.set(id, r.date);

  const initial = (set?.prompt_ids as string[]) ?? pickDailyPrompts(date, prompts ?? [], used);
  const locked = date < today || (date === today && (runs ?? []).length > 0);

  return (
    <div className="grid gap-4">
      <p className="text-[12.5px]">
        <Link href="/admin/schedule" className="text-drift hover:text-foam">
          ← Schedule
        </Link>
      </p>
      {locked && <Notice tone="error">This day has already been played, so its prompts can&apos;t change.</Notice>}
      <Panel title={`Prompts for ${date}`}>
        <SchedulePicker
          initial={initial}
          prompts={(prompts ?? []).map((p) => ({ ...p, lastUsed: lastUsed.get(p.id) ?? null }))}
          locked={locked}
          save={saveSchedule.bind(null, date)}
          clear={set && !locked ? clearSchedule.bind(null, date) : undefined}
        />
      </Panel>
    </div>
  );
}
