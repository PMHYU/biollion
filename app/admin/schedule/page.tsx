import Link from "next/link";
import { Badge, LinkButton, Notice, Panel } from "@/components/admin/ui";
import { NO_REPEAT_DAYS, pickDailyPrompts } from "@/lib/daily-set";
import { adminDb } from "@/lib/supabase/admin";
import { addDays, appToday, diveNumber } from "@/lib/time";

const DAYS = 14;

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const today = appToday();
  const db = adminDb();
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, i));

  const [{ data: sets }, { data: prompts }, { data: runsToday }] = await Promise.all([
    db.from("daily_sets").select("date, prompt_ids, auto_picked").gte("date", addDays(today, -NO_REPEAT_DAYS)).lte("date", dates[DAYS - 1]),
    db.from("prompts").select("id, text, theme, subtopic").eq("active", true),
    db.from("daily_runs").select("id").eq("date", today).limit(1),
  ]);
  const byDate = new Map((sets ?? []).map((s) => [s.date as string, s]));
  const promptById = new Map((prompts ?? []).map((p) => [p.id, p]));

  const usedRecently = (date: string) => {
    const used = new Set<string>();
    for (let d = 1; d <= NO_REPEAT_DAYS; d++) for (const id of (byDate.get(addDays(date, -d))?.prompt_ids as string[]) ?? []) used.add(id);
    return used;
  };
  const view = dates.map((date) => {
    const saved = byDate.get(date);
    if (saved) return { date, ids: saved.prompt_ids as string[], kind: saved.auto_picked ? "auto" : "scheduled" };
    const ids = pickDailyPrompts(date, prompts ?? [], usedRecently(date));
    byDate.set(date, { date, prompt_ids: ids, auto_picked: true });
    return { date, ids, kind: "preview" };
  });

  return (
    <div className="grid gap-4">
      {msg && <Notice>{msg}</Notice>}
      <Panel title="Daily schedule">
        <p className="mb-3 text-[12.5px] text-drift">
          Days you don&apos;t schedule are auto-picked (7 prompts across all themes, no repeats within {NO_REPEAT_DAYS} days).
          Previews can still change until the day is played. Today can only be changed before anyone starts.
        </p>
        <ul className="grid gap-3 md:grid-cols-2">
          {view.map((d) => {
            const locked = d.date === today && (runsToday ?? []).length > 0;
            return (
              <li key={d.date} className="border border-line bg-abyss/40 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[13px] text-foam">
                    <span className="font-medium">
                      {new Date(`${d.date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                    </span>{" "}
                    <span className="text-drift">· Dive #{diveNumber(d.date)}</span>{" "}
                    {d.date === today && <Badge tone="ok">Today</Badge>}{" "}
                    <Badge tone={d.kind === "scheduled" ? "warn" : "quiet"}>
                      {d.kind === "scheduled" ? "Scheduled" : d.kind === "auto" ? "Auto-picked" : "Auto (preview)"}
                    </Badge>
                  </p>
                  {locked ? (
                    <span className="text-[11px] text-drift">In play</span>
                  ) : (
                    <LinkButton href={`/admin/schedule/${d.date}`} className="!px-2 !py-1 text-[11.5px]">
                      Edit
                    </LinkButton>
                  )}
                </div>
                <ol className="space-y-0.5 text-[12.5px]">
                  {d.ids.map((id, i) => (
                    <li key={id} className="truncate">
                      <span className="text-drift">{i + 1}.</span>{" "}
                      <Link href={`/admin/prompts/${id}`} className="text-foam/90 hover:text-lumen">
                        {promptById.get(id)?.text ?? "(inactive prompt)"}
                      </Link>
                    </li>
                  ))}
                </ol>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
