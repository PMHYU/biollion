import "server-only";
import { adminDb } from "./supabase/admin";
import type { ItemTier } from "./tiers";
import { addDays, effectiveStreak } from "./time";

export type BoardTab = "today" | "week" | "all" | "streak";

export interface BoardRow {
  userId: string;
  nickname: string;
  value: number;
  tiers?: (ItemTier | null)[];
  detail?: string;
}

interface RunJoin {
  user_id: string;
  total_points: number;
  finished_at: string;
  profiles: { nickname: string; is_banned: boolean } | null;
  daily_run_items?: { position: number; tier: ItemTier | null }[];
}

async function finishedRuns(fromDate: string | null, toDate: string, withItems: boolean): Promise<RunJoin[]> {
  let q = adminDb()
    .from("daily_runs")
    .select(
      withItems
        ? "user_id, total_points, finished_at, profiles!inner(nickname, is_banned), daily_run_items(position, tier)"
        : "user_id, total_points, finished_at, profiles!inner(nickname, is_banned)",
    )
    .not("finished_at", "is", null)
    .lte("date", toDate)
    .eq("profiles.is_banned", false);
  if (fromDate) q = q.gte("date", fromDate);
  const { data } = await q.limit(20000);
  return (data ?? []) as unknown as RunJoin[];
}

export async function getBoard(tab: BoardTab, today: string, limit = 50): Promise<BoardRow[]> {
  if (tab === "streak") {
    const { data } = await adminDb()
      .from("profiles")
      .select("id, nickname, current_streak, best_streak, last_daily_date")
      .eq("is_banned", false)
      .gt("best_streak", 0)
      .order("best_streak", { ascending: false })
      .limit(limit);
    return (data ?? []).map((p) => ({
      userId: p.id,
      nickname: p.nickname,
      value: p.best_streak,
      detail: `current ${effectiveStreak(p.current_streak, p.last_daily_date, today)}`,
    }));
  }

  if (tab === "today") {
    const runs = await finishedRuns(today, today, true);
    return runs
      .sort((a, b) => b.total_points - a.total_points || a.finished_at.localeCompare(b.finished_at))
      .slice(0, limit)
      .map((r) => ({
        userId: r.user_id,
        nickname: r.profiles!.nickname,
        value: r.total_points * 10,
        tiers: Array.from({ length: 7 }, (_, i) => r.daily_run_items?.find((it) => it.position === i + 1)?.tier ?? null),
      }));
  }

  const runs = await finishedRuns(tab === "week" ? addDays(today, -6) : null, today, false);
  const byUser = new Map<string, { nickname: string; points: number; dives: number }>();
  for (const r of runs) {
    const u = byUser.get(r.user_id) ?? { nickname: r.profiles!.nickname, points: 0, dives: 0 };
    u.points += r.total_points;
    u.dives++;
    byUser.set(r.user_id, u);
  }
  return [...byUser]
    .sort((a, b) => b[1].points - a[1].points)
    .slice(0, limit)
    .map(([userId, u]) => ({
      userId,
      nickname: u.nickname,
      value: u.points * 10,
      detail: `${u.dives} ${u.dives === 1 ? "dive" : "dives"}`,
    }));
}
