import "server-only";
import { matchAnswer, normalize, type AnswerEntry } from "./matching";
import { scoreChronologically, type LockEvent } from "./rescore-core";
import { adminDb } from "./supabase/admin";
import type { ItemTier } from "./tiers";

export interface RescoreResult {
  items: number;
  changed: number;
  newlyAccepted: number;
}

interface ItemJoin {
  run_id: string;
  position: number;
  answer_id: string | null;
  tier: ItemTier | null;
  points: number;
  served_at: string | null;
  daily_runs: { date: string; user_id: string; finished_at: string | null };
}

interface Sub {
  id: string;
  run_id: string;
  position: number;
  raw_text: string;
  created_at: string;
}

export async function rescorePromptOnDate(promptId: string, date: string): Promise<RescoreResult> {
  const db = adminDb();

  const [{ data: answers }, { data: nearMisses }, { data: itemsRaw }] = await Promise.all([
    db.from("prompt_answers").select("id, canonical, aliases, exact_aliases, exact_only, prior_popularity").eq("prompt_id", promptId),
    db.from("prompt_near_misses").select("text").eq("prompt_id", promptId),
    db
      .from("daily_run_items")
      .select("run_id, position, answer_id, tier, points, served_at, daily_runs!inner(date, user_id, finished_at)")
      .eq("prompt_id", promptId)
      .eq("daily_runs.date", date),
  ]);
  const items = (itemsRaw ?? []) as unknown as ItemJoin[];
  if (!items.length) return { items: 0, changed: 0, newlyAccepted: 0 };

  const entries: (AnswerEntry & { prior: number })[] = (answers ?? []).map((a) => ({
    id: a.id,
    canonical: a.canonical,
    aliases: a.aliases,
    exactAliases: a.exact_aliases,
    exactOnly: a.exact_only,
    prior: a.prior_popularity,
  }));
  const nm = (nearMisses ?? []).map((n) => n.text);
  const runIds = [...new Set(items.map((i) => i.run_id))];

  const [{ data: subsRaw }, { data: otherLocked }] = await Promise.all([
    db
      .from("daily_submissions")
      .select("id, run_id, position, raw_text, created_at")
      .eq("prompt_id", promptId)
      .in("run_id", runIds)
      .order("created_at"),
    db
      .from("daily_run_items")
      .select("run_id, prompt_answers(canonical)")
      .in("run_id", runIds)
      .neq("prompt_id", promptId)
      .not("answer_id", "is", null),
  ]);
  const subs = (subsRaw ?? []) as Sub[];

  const usedElsewhere = new Map<string, Set<string>>();
  for (const row of (otherLocked ?? []) as unknown as { run_id: string; prompt_answers: { canonical: string } | null }[]) {
    if (!row.prompt_answers) continue;
    const set = usedElsewhere.get(row.run_id) ?? new Set<string>();
    set.add(normalize(row.prompt_answers.canonical));
    usedElsewhere.set(row.run_id, set);
  }

  const locks = new Map<string, { sub: Sub; answerId: string; wasFuzzy: boolean }>();
  const matchById = new Map<string, { answerId: string | null; wasFuzzy: boolean }>();
  for (const item of items) {
    const key = `${item.run_id}:${item.position}`;
    const mine = subs.filter((s) => s.run_id === item.run_id && s.position === item.position);
    for (const s of mine) {
      const m = matchAnswer(s.raw_text, entries, { nearMisses: nm });
      matchById.set(s.id, { answerId: m.matched ? m.canonicalId! : null, wasFuzzy: m.wasFuzzy });
      if (locks.has(key) || !m.matched) continue;
      const used = usedElsewhere.get(item.run_id);
      if (used?.has(normalize(m.canonical!))) continue;
      locks.set(key, { sub: s, answerId: m.canonicalId!, wasFuzzy: m.wasFuzzy });
    }
  }

  const priorOf = new Map(entries.map((e) => [e.id, e.prior]));
  const events: LockEvent[] = [...locks].map(([key, l]) => ({
    key,
    answerId: l.answerId,
    prior: priorOf.get(l.answerId) ?? 3,
    at: l.sub.created_at,
  }));
  const scores = scoreChronologically(events);

  let changed = 0;
  let newlyAccepted = 0;
  const touchedRuns = new Set<string>();

  for (const item of items) {
    const key = `${item.run_id}:${item.position}`;
    const lock = locks.get(key);
    const score = scores.get(key);
    const nextAnswer = lock?.answerId ?? null;
    const nextTier: ItemTier | null = score?.tier ?? (item.served_at ? "miss" : item.tier);
    const nextPoints = score?.points ?? 0;

    if (nextAnswer !== item.answer_id || nextTier !== item.tier || nextPoints !== item.points) {
      changed++;
      if (nextAnswer && !item.answer_id) newlyAccepted++;
      touchedRuns.add(item.run_id);
      await db
        .from("daily_run_items")
        .update({ answer_id: nextAnswer, tier: nextTier, points: nextPoints })
        .eq("run_id", item.run_id)
        .eq("position", item.position);
    }

    for (const s of subs.filter((x) => x.run_id === item.run_id && x.position === item.position)) {
      const isLock = lock?.sub.id === s.id;
      const m = matchById.get(s.id);
      await db
        .from("daily_submissions")
        .update({
          accepted: isLock,
          answer_id: m?.answerId ?? null,
          was_fuzzy: m?.wasFuzzy ?? false,
          tier: isLock ? score?.tier : null,
          points: isLock ? (score?.points ?? 0) : 0,
          share: isLock && score ? Number(score.share.toFixed(4)) : null,
        })
        .eq("id", s.id);
    }
  }

  for (const runId of touchedRuns) {
    const { data: runItems } = await db.from("daily_run_items").select("points").eq("run_id", runId);
    const total = (runItems ?? []).reduce((n, r) => n + (r.points ?? 0), 0);
    await db.from("daily_runs").update({ total_points: total }).eq("id", runId).not("finished_at", "is", null);
  }

  return { items: items.length, changed, newlyAccepted };
}
