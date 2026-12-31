import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Ocean } from "@/components/ocean/Ocean";
import { requireProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { CREATURE_BY_ID } from "@/lib/creatures";
import { answerCounts, getRun } from "@/lib/daily-server";
import { formatDepth, METRES_PER_POINT } from "@/lib/depth";
import { getBoard } from "@/lib/leaderboard";
import { adminDb } from "@/lib/supabase/admin";
import { estimateShare, tierEmoji, tierForShare } from "@/lib/tiers";
import { appToday, diveNumber, effectiveStreak } from "@/lib/time";
import { CreatureReveal } from "./CreatureReveal";
import { Haul, type HaulRound } from "./Haul";
import { ShareButtons } from "./ShareButtons";

export const metadata: Metadata = { title: `Today's dive · ${APP_NAME}` };
export const dynamic = "force-dynamic";

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const profile = await requireProfile("/daily/results");
  const today = appToday();
  const found = await getRun(profile.id, today);
  if (!found?.run.finished_at) redirect("/daily");
  const { run, items } = found;
  const db = adminDb();

  const promptIds = items.map((i) => i.prompt_id);
  const [{ data: prompts }, { data: answers }] = await Promise.all([
    db.from("prompts").select("id, text, subtopic").in("id", promptIds),
    db.from("prompt_answers").select("id, canonical, prompt_id, prior_popularity, note").in("prompt_id", promptIds),
  ]);
  const promptById = new Map((prompts ?? []).map((p) => [p.id, p]));
  const canonicalById = new Map((answers ?? []).map((a) => [a.id, a.canonical as string]));

  const rounds: HaulRound[] = await Promise.all(
    items.map(async (item) => {
      const { counts, total } = await answerCounts(item.prompt_id, today);
      const list = (answers ?? [])
        .filter((a) => a.prompt_id === item.prompt_id)
        .map((a) => {
          const count = counts.get(a.id) ?? 0;
          const tier = tierForShare(estimateShare(count, total, a.prior_popularity));
          return { id: a.id as string, canonical: a.canonical as string, note: (a.note as string | null) ?? null, count, tier: tier.id, points: tier.points };
        })
        .sort((x, y) => y.points - x.points || x.count - y.count || x.canonical.localeCompare(y.canonical));
      return {
        position: item.position,
        prompt: promptById.get(item.prompt_id)?.text ?? "",
        yourAnswer: item.answer_id ? (canonicalById.get(item.answer_id) ?? null) : null,
        yourAnswerId: item.answer_id,
        yourTier: item.tier,
        yourPoints: item.points,
        othersChose: item.answer_id ? Math.max(0, (counts.get(item.answer_id) ?? 1) - 1) : 0,
        answers: list,
      };
    }),
  );

  const board = await getBoard("today", today, 50);
  const myRank = board.findIndex((r) => r.userId === profile.id) + 1;
  const streak = effectiveStreak(profile.current_streak, profile.last_daily_date, today);
  const number = run.dive_number ?? diveNumber(today);
  const depth = run.total_points * METRES_PER_POINT;
  const emojis = items.map((i) => tierEmoji(i.tier)).join("");

  const { new: newParam } = await searchParams;
  const newCreatures = (newParam ?? "").split(",").filter((id) => CREATURE_BY_ID.has(id));

  return (
    <>
      <Ocean depth={Math.min(depth, 7000)} labels={false} />
      {newCreatures.length > 0 && <CreatureReveal ids={newCreatures} />}
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
        <section className="glass p-5 text-center">
          <p className="label-caps text-[13px]">
            {APP_NAME} · Dive #{number}
          </p>
          <p className="mt-2 font-display text-[64px] leading-none tabular-nums text-lumen glow-text">{formatDepth(depth)}</p>
          <p className="mt-1 text-[22px] tracking-[0.15em]" aria-label="Tier per prompt">
            {emojis}
          </p>
          <p className="mt-2 text-[13px] text-foam/80">
            {run.total_points} points · {myRank > 0 ? `#${myRank} of ${board.length} today` : ""} · streak {streak}{" "}
            {streak === 1 ? "day" : "days"}
          </p>
          <ShareButtons runId={run.id} text={`${APP_NAME} #${number} · ${formatDepth(depth)}\n${emojis}`} />
        </section>

        <Haul rounds={rounds} />

        <section className="glass mt-4 p-5" aria-labelledby="board">
          <div className="flex items-baseline justify-between">
            <h2 id="board" className="label-caps text-[13px]">
              Today&apos;s deepest
            </h2>
            <Link href="/leaderboard" className="text-[13px] text-lumen underline-offset-4 hover:underline">
              Full leaderboard →
            </Link>
          </div>
          <ol className="mt-3 space-y-1.5">
            {board.slice(0, 5).map((row, i) => (
              <li
                key={row.userId}
                className={`flex items-center justify-between gap-3 text-[14px] ${row.userId === profile.id ? "text-lumen" : "text-foam"}`}
              >
                <span>
                  <span className="inline-block w-6 text-drift">{i + 1}.</span>
                  {row.nickname}
                </span>
                <span className="font-display text-[18px] tabular-nums">{formatDepth(row.value)}</span>
              </li>
            ))}
          </ol>
        </section>

        <nav className="mt-5 grid grid-cols-3 gap-2">
          <Link href="/" className="border-2 border-line py-2 text-center font-display text-[18px] uppercase tracking-[0.15em] text-drift hover:text-foam">
            Home
          </Link>
          <Link href="/jar" className="border-2 border-line py-2 text-center font-display text-[18px] uppercase tracking-[0.15em] text-drift hover:text-foam">
            Jar
          </Link>
          <Link
            href="/study"
            className="border-2 border-lumen/70 py-2 text-center font-display text-[18px] uppercase tracking-[0.15em] text-lumen hover:bg-lumen/10"
          >
            Study
          </Link>
        </nav>
      </main>
    </>
  );
}
