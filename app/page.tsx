import Link from "next/link";
import { CreatureSvg } from "@/components/creatures/CreatureSvg";
import { Ocean } from "@/components/ocean/Ocean";
import { SurfaceScene } from "@/components/ocean/SurfaceScene";
import { getProfile } from "@/lib/auth";
import { APP_NAME, SUBTITLE, TAGLINE } from "@/lib/brand";
import { CREATURES } from "@/lib/creatures";
import { getRun } from "@/lib/daily-server";
import { formatDepth, METRES_PER_POINT } from "@/lib/depth";
import { adminDb } from "@/lib/supabase/admin";
import { appToday, diveNumber, effectiveStreak } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Home() {
  const profile = await getProfile();
  const today = appToday();
  let todayRun: Awaited<ReturnType<typeof getRun>> = null;
  let owned = new Set<string>();
  if (profile) {
    const [run, { data }] = await Promise.all([
      getRun(profile.id, today),
      adminDb().from("user_creatures").select("creature_id").eq("user_id", profile.id),
    ]);
    todayRun = run;
    owned = new Set((data ?? []).map((r) => r.creature_id as string));
  }
  const finished = Boolean(todayRun?.run.finished_at);
  const streak = profile ? effectiveStreak(profile.current_streak, profile.last_daily_date, today) : 0;

  return (
    <>
      <Ocean depth={0} labels={false} specimens={[...owned]} />
      <SurfaceScene />
      <main className="relative z-10 mx-auto flex min-h-dvh max-w-md flex-col items-center px-4 pb-8 text-center">
        <div className="mt-[8vh] sm:mt-[10vh]">
          <h1 className="font-display text-[66px] uppercase leading-none tracking-[0.06em] text-foam glow-text sm:text-[100px]">
            {APP_NAME}
          </h1>
          <p className="mt-2 font-display text-[22px] uppercase tracking-[0.22em] text-lumen sm:text-[26px] sm:tracking-[0.3em]">
            {TAGLINE}
          </p>
          <p className="mt-1 font-display text-[16px] uppercase tracking-[0.25em] text-drift">{SUBTITLE}</p>
        </div>

        <div className="glass mt-auto flex w-full flex-col gap-3 p-4">
          {profile ? (
            <div className="flex items-center justify-between text-left">
              <div>
                <p className="text-[12px] text-drift">Diving as</p>
                <p className="font-display text-[22px] leading-none text-foam">{profile.nickname}</p>
              </div>
              <div className="text-right">
                <p className="text-[12px] text-drift">Streak</p>
                <p className="font-display text-[22px] leading-none text-coral tabular-nums">
                  {streak} {streak === 1 ? "day" : "days"}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-[13px] leading-relaxed text-foam/85">Seven prompts a day. Rarer correct answers sink you deeper.</p>
          )}

          {finished ? (
            <Link
              href="/daily/results"
              className="block border-2 border-coral/60 bg-coral/10 py-3 font-display text-[22px] uppercase tracking-[0.15em] text-coral hover:bg-coral/20"
            >
              Dive #{diveNumber(today)} done · {formatDepth((todayRun?.run.total_points ?? 0) * METRES_PER_POINT)}
            </Link>
          ) : (
            <Link
              href="/daily"
              className="block border-2 border-coral bg-coral/20 py-3 font-display text-[24px] uppercase tracking-[0.2em] text-coral hover:bg-coral/30"
            >
              ▼ {todayRun ? "Continue today's dive" : "Dive today"} ▼
            </Link>
          )}
          <Link
            href="/study"
            className="block border-2 border-lumen/70 bg-lumen/10 py-3 font-display text-[22px] uppercase tracking-[0.2em] text-lumen hover:bg-lumen/20"
          >
            Study dive
          </Link>

          {profile ? (
            <>
              <Link href="/jar" className="flex items-center justify-between gap-2 border border-line bg-abyss/40 px-3 py-2 hover:border-drift/60">
                <span className="flex gap-1.5">
                  {CREATURES.map((c) => (
                    <CreatureSvg key={c.id} id={c.id} locked={!owned.has(c.id)} glow={false} className="w-7" />
                  ))}
                </span>
                <span className="shrink-0 text-[12px] text-drift">
                  Jar {owned.size}/{CREATURES.length} →
                </span>
              </Link>
              <div className="flex justify-center gap-4 text-[13px]">
                <Link href="/leaderboard" className="text-foam/85 underline-offset-4 hover:underline">
                  Leaderboard
                </Link>
                <Link href="/study/progress" className="text-foam/85 underline-offset-4 hover:underline">
                  My progress
                </Link>
                <Link href="/settings" className="text-foam/85 underline-offset-4 hover:underline">
                  Settings
                </Link>
              </div>
            </>
          ) : (
            <div className="flex justify-center gap-4 text-[13px]">
              <Link href="/join" className="text-foam/80 underline-offset-4 hover:underline">
                New here? Join your class →
              </Link>
              <Link href="/settings" className="text-foam/60 underline-offset-4 hover:underline">
                Settings
              </Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
