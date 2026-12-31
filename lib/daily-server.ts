import "server-only";
import { pickDailyPrompts, NO_REPEAT_DAYS } from "./daily-set";
import { adminDb } from "./supabase/admin";
import { PROMPT_GRACE_SECONDS, PROMPT_SECONDS, PROMPTS_PER_DAY, type ItemTier } from "./tiers";
import { addDays } from "./time";

export async function getOrCreateDailySet(date: string): Promise<string[]> {
  const db = adminDb();
  const { data: existing } = await db.from("daily_sets").select("prompt_ids").eq("date", date).maybeSingle();
  if (existing) return existing.prompt_ids as string[];

  const [{ data: pool }, { data: recent }] = await Promise.all([
    db.from("prompts").select("id, theme").eq("active", true),
    db.from("daily_sets").select("prompt_ids").gte("date", addDays(date, -NO_REPEAT_DAYS)).lt("date", date),
  ]);
  const used = new Set((recent ?? []).flatMap((r) => r.prompt_ids as string[]));
  const ids = pickDailyPrompts(date, pool ?? [], used);
  if (ids.length < PROMPTS_PER_DAY) throw new Error("Not enough active prompts to build a daily set");

  await db.from("daily_sets").upsert({ date, prompt_ids: ids, auto_picked: true }, { onConflict: "date", ignoreDuplicates: true });
  const { data: saved } = await db.from("daily_sets").select("prompt_ids").eq("date", date).single();
  return saved!.prompt_ids as string[];
}

export interface RunRow {
  id: string;
  user_id: string;
  date: string;
  finished_at: string | null;
  total_points: number;
  dive_number: number | null;
}

export interface ItemRow {
  run_id: string;
  position: number;
  prompt_id: string;
  served_at: string | null;
  answer_id: string | null;
  tier: ItemTier | null;
  points: number;
  attempts: number;
}

export type ItemStatus = "unserved" | "open" | "answered" | "missed";

export const WINDOW_MS = PROMPT_SECONDS * 1000;
export const SERVER_WINDOW_MS = (PROMPT_SECONDS + PROMPT_GRACE_SECONDS) * 1000;

export function itemStatus(item: ItemRow, now = Date.now()): ItemStatus {
  if (item.tier === "miss") return "missed";
  if (item.tier) return "answered";
  if (!item.served_at) return "unserved";
  return now > Date.parse(item.served_at) + SERVER_WINDOW_MS ? "missed" : "open";
}

export async function getRun(userId: string, date: string): Promise<{ run: RunRow; items: ItemRow[] } | null> {
  const db = adminDb();
  const { data: run } = await db
    .from("daily_runs")
    .select("id, user_id, date, finished_at, total_points, dive_number")
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();
  if (!run) return null;
  const { data: items } = await db.from("daily_run_items").select("*").eq("run_id", run.id).order("position");
  return { run: run as RunRow, items: (items ?? []) as ItemRow[] };
}

export async function getRunById(runId: string, userId: string): Promise<{ run: RunRow; items: ItemRow[] } | null> {
  const db = adminDb();
  const { data: run } = await db
    .from("daily_runs")
    .select("id, user_id, date, finished_at, total_points, dive_number")
    .eq("id", runId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!run) return null;
  const { data: items } = await db.from("daily_run_items").select("*").eq("run_id", runId).order("position");
  return { run: run as RunRow, items: (items ?? []) as ItemRow[] };
}

export async function closeExpiredItems(items: ItemRow[]): Promise<void> {
  const expired = items.filter((i) => !i.tier && itemStatus(i) === "missed");
  if (!expired.length) return;
  const db = adminDb();
  await Promise.all(
    expired.map((i) =>
      db
        .from("daily_run_items")
        .update({ tier: "miss", points: 0 })
        .eq("run_id", i.run_id)
        .eq("position", i.position)
        .is("tier", null),
    ),
  );
  for (const i of expired) {
    i.tier = "miss";
    i.points = 0;
  }
}

export async function answerCounts(
  promptId: string,
  date: string,
  excludeUserId?: string,
): Promise<{ counts: Map<string, number>; total: number }> {
  let query = adminDb()
    .from("daily_run_items")
    .select("answer_id, daily_runs!inner(date, user_id)")
    .eq("prompt_id", promptId)
    .not("answer_id", "is", null)
    .eq("daily_runs.date", date);
  if (excludeUserId) query = query.neq("daily_runs.user_id", excludeUserId);
  const { data } = await query;
  const counts = new Map<string, number>();
  for (const row of data ?? []) counts.set(row.answer_id as string, (counts.get(row.answer_id as string) ?? 0) + 1);
  return { counts, total: data?.length ?? 0 };
}
