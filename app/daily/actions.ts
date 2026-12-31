"use server";

import { z } from "zod";
import { requireProfileForAction } from "@/lib/auth";
import {
  answerCounts,
  closeExpiredItems,
  getOrCreateDailySet,
  getRunById,
  itemStatus,
  WINDOW_MS,
  type ItemRow,
} from "@/lib/daily-server";
import { matchAnswer, normalize, type AnswerEntry } from "@/lib/matching";
import { adminDb } from "@/lib/supabase/admin";
import { estimateShare, MAX_ATTEMPTS_PER_PROMPT, PROMPTS_PER_DAY, tierForShare, type ItemTier, type TierId } from "@/lib/tiers";
import { appToday, diveNumber } from "@/lib/time";

export interface ClientItem {
  position: number;
  status: "unserved" | "open" | "answered" | "missed";
  tier: ItemTier | null;
  points: number;
}

export interface StartResult {
  runId: string;
  diveNumber: number;
  finished: boolean;
  items: ClientItem[];
}

export interface ServedPrompt {
  position: number;
  text: string;
  subtopic: string;
  remainingMs: number;
  status: ClientItem["status"];
}

export type SubmitResult =
  | { status: "accepted"; tier: TierId; points: number; canonical: string; wasFuzzy: boolean; totalPoints: number }
  | { status: "rejected" | "duplicate" | "too-many"; message: string; attemptsLeft: number }
  | { status: "expired" | "closed"; totalPoints: number };

const toClient = (i: ItemRow): ClientItem => ({
  position: i.position,
  status: itemStatus(i),
  tier: i.tier,
  points: i.points,
});

const total = (items: ItemRow[]) => items.reduce((n, i) => n + (i.tier && i.tier !== "miss" ? i.points : 0), 0);

const RunId = z.uuid();
const Position = z.number().int().min(1).max(PROMPTS_PER_DAY);

async function ownRun(runId: string) {
  const profile = await requireProfileForAction();
  const found = await getRunById(RunId.parse(runId), profile.id);
  if (!found) throw new Error("Dive not found");
  return { profile, ...found };
}

export async function startDailyRun(): Promise<StartResult> {
  const profile = await requireProfileForAction();
  const date = appToday();
  const db = adminDb();
  const number = diveNumber(date);

  let { data: run } = await db
    .from("daily_runs")
    .select("id, finished_at")
    .eq("user_id", profile.id)
    .eq("date", date)
    .maybeSingle();

  if (!run) {
    const promptIds = await getOrCreateDailySet(date);
    const { data: created, error } = await db
      .from("daily_runs")
      .insert({ user_id: profile.id, date, dive_number: number })
      .select("id, finished_at")
      .single();
    if (error) {
      const { data: again } = await db.from("daily_runs").select("id, finished_at").eq("user_id", profile.id).eq("date", date).single();
      run = again;
    } else {
      run = created;
      await db
        .from("daily_run_items")
        .insert(promptIds.map((prompt_id, i) => ({ run_id: created.id, position: i + 1, prompt_id })));
    }
  }

  const found = await getRunById(run!.id, profile.id);
  await closeExpiredItems(found!.items);
  return { runId: run!.id, diveNumber: number, finished: Boolean(run!.finished_at), items: found!.items.map(toClient) };
}

export async function serveDailyPrompt(runId: string, rawPosition: number): Promise<ServedPrompt> {
  const position = Position.parse(rawPosition);
  const { run, items } = await ownRun(runId);
  if (run.finished_at) throw new Error("This dive is already finished");
  await closeExpiredItems(items);

  const earlierOpen = items.some((i) => i.position < position && ["unserved", "open"].includes(itemStatus(i)));
  if (earlierOpen) throw new Error("Finish the earlier prompts first");

  const item = items.find((i) => i.position === position);
  if (!item) throw new Error("No such prompt");
  const db = adminDb();

  if (!item.served_at) {
    const now = new Date().toISOString();
    await db.from("daily_run_items").update({ served_at: now }).eq("run_id", run.id).eq("position", position).is("served_at", null);
    const { data: fresh } = await db
      .from("daily_run_items")
      .select("served_at")
      .eq("run_id", run.id)
      .eq("position", position)
      .single();
    item.served_at = fresh!.served_at;
  }

  const { data: prompt } = await db.from("prompts").select("text, subtopic").eq("id", item.prompt_id).single();
  return {
    position,
    text: prompt!.text,
    subtopic: prompt!.subtopic,
    remainingMs: Math.max(0, Date.parse(item.served_at!) + WINDOW_MS - Date.now()),
    status: itemStatus(item),
  };
}

export async function submitDailyAnswer(runId: string, rawPosition: number, rawText: string): Promise<SubmitResult> {
  const position = Position.parse(rawPosition);
  const text = z.string().trim().min(1).max(120).parse(rawText);
  const { profile, run, items } = await ownRun(runId);
  const item = items.find((i) => i.position === position);
  if (!item || run.finished_at) return { status: "closed", totalPoints: total(items) };

  const status = itemStatus(item);
  if (status === "answered") return { status: "closed", totalPoints: total(items) };
  if (status !== "open") {
    await closeExpiredItems(items);
    return { status: "expired", totalPoints: total(items) };
  }

  const db = adminDb();

  const attempts = item.attempts + 1;
  await db.from("daily_run_items").update({ attempts }).eq("run_id", run.id).eq("position", position);
  if (attempts > MAX_ATTEMPTS_PER_PROMPT) {
    return { status: "too-many", message: "That's the limit for this prompt.", attemptsLeft: 0 };
  }
  const attemptsLeft = MAX_ATTEMPTS_PER_PROMPT - attempts;

  const [{ data: answers }, { data: nearMisses }] = await Promise.all([
    db
      .from("prompt_answers")
      .select("id, canonical, aliases, exact_aliases, exact_only, prior_popularity")
      .eq("prompt_id", item.prompt_id),
    db.from("prompt_near_misses").select("text").eq("prompt_id", item.prompt_id),
  ]);
  const entries: (AnswerEntry & { prior: number })[] = (answers ?? []).map((a) => ({
    id: a.id,
    canonical: a.canonical,
    aliases: a.aliases,
    exactAliases: a.exact_aliases,
    exactOnly: a.exact_only,
    prior: a.prior_popularity,
  }));
  const match = matchAnswer(text, entries, { nearMisses: (nearMisses ?? []).map((n) => n.text) });

  const record = (fields: Record<string, unknown>) =>
    db.from("daily_submissions").insert({ run_id: run.id, prompt_id: item.prompt_id, position, raw_text: text, ...fields });

  if (!match.matched || !match.canonicalId) {
    await record({ accepted: false });
    return { status: "rejected", message: "Not recognised. Try another!", attemptsLeft };
  }

  const lockedIds = items.filter((i) => i.answer_id).map((i) => i.answer_id!);
  if (lockedIds.length) {
    const { data: used } = await db.from("prompt_answers").select("canonical").in("id", lockedIds);
    const key = normalize(match.canonical!);
    if ((used ?? []).some((u) => normalize(u.canonical) === key)) {
      await record({ accepted: false, answer_id: match.canonicalId });
      return { status: "duplicate", message: `You already used "${match.canonical}" today. Try another!`, attemptsLeft };
    }
  }

  const entry = entries.find((e) => e.id === match.canonicalId)!;
  const { counts, total: totalOthers } = await answerCounts(item.prompt_id, run.date, profile.id);
  const share = estimateShare(counts.get(entry.id) ?? 0, totalOthers, entry.prior);
  const tier = tierForShare(share);

  const { data: locked } = await db
    .from("daily_run_items")
    .update({ answer_id: entry.id, tier: tier.id, points: tier.points })
    .eq("run_id", run.id)
    .eq("position", position)
    .is("tier", null)
    .select("position");
  if (!locked?.length) return { status: "closed", totalPoints: total(items) };

  await record({
    accepted: true,
    answer_id: entry.id,
    was_fuzzy: match.wasFuzzy,
    tier: tier.id,
    points: tier.points,
    share: Number(share.toFixed(4)),
  });

  item.tier = tier.id;
  item.points = tier.points;
  item.answer_id = entry.id;
  return {
    status: "accepted",
    tier: tier.id,
    points: tier.points,
    canonical: entry.canonical,
    wasFuzzy: match.wasFuzzy,
    totalPoints: total(items),
  };
}

export async function expireDailyPrompt(runId: string, rawPosition: number): Promise<{ status: ClientItem["status"]; remainingMs: number }> {
  const position = Position.parse(rawPosition);
  const { items } = await ownRun(runId);
  const item = items.find((i) => i.position === position);
  if (!item) throw new Error("No such prompt");
  const status = itemStatus(item);
  if (status === "open" && item.served_at) {
    const served = Date.parse(item.served_at);
    if (Date.now() >= served + WINDOW_MS) {
      await adminDb()
        .from("daily_run_items")
        .update({ tier: "miss", points: 0 })
        .eq("run_id", item.run_id)
        .eq("position", position)
        .is("tier", null);
      return { status: "missed", remainingMs: 0 };
    }
    return { status: "open", remainingMs: served + WINDOW_MS - Date.now() };
  }
  if (status === "missed") await closeExpiredItems([item]);
  return { status, remainingMs: 0 };
}

export interface FinishResult {
  total: number;
  streak: number;
  newCreatures: string[];
}

export async function finishDailyRun(runId: string): Promise<FinishResult> {
  const { run } = await ownRun(runId);
  const { data, error } = await adminDb().rpc("finish_daily_run", { p_run_id: run.id });
  if (error) throw new Error(error.message.includes("not complete") ? "Some prompts are still open" : "Couldn't finish the dive");
  const r = data as { total: number; streak: number; newCreatures: string[] };
  return { total: r.total, streak: r.streak, newCreatures: r.newCreatures ?? [] };
}
