import type { Metadata } from "next";
import Link from "next/link";
import { CreatureSvg } from "@/components/creatures/CreatureSvg";
import { Ocean } from "@/components/ocean/Ocean";
import { requireProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { CREATURES } from "@/lib/creatures";
import { adminDb } from "@/lib/supabase/admin";
import { appToday, effectiveStreak } from "@/lib/time";

export const metadata: Metadata = { title: `Specimen jar · ${APP_NAME}` };
export const dynamic = "force-dynamic";

export default async function JarPage() {
  const profile = await requireProfile("/jar");
  const { data } = await adminDb().from("user_creatures").select("creature_id, unlocked_at").eq("user_id", profile.id);
  const owned = new Map((data ?? []).map((r) => [r.creature_id as string, r.unlocked_at as string]));
  const streak = effectiveStreak(profile.current_streak, profile.last_daily_date, appToday());

  return (
    <>
      <Ocean depth={1400} labels={false} />
      <main className="relative z-10 mx-auto max-w-3xl px-4 py-8">
        <div className="glass p-5">
          <Link href="/" className="font-display text-[15px] uppercase tracking-[0.25em] text-drift hover:text-foam">
            ← Home
          </Link>
          <h1 className="mt-3 font-display text-[40px] uppercase leading-none tracking-[0.06em] text-foam glow-text">
            Specimen jar
          </h1>
          <p className="mt-2 text-[13px] text-foam/80">
            Keep a daily streak to collect deep-sea specimens. Current streak:{" "}
            <span className="text-lumen">
              {streak} {streak === 1 ? "day" : "days"}
            </span>{" "}
            · best {profile.best_streak} · {owned.size}/{CREATURES.length} collected
          </p>

          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {CREATURES.map((c) => {
              const unlocked = owned.get(c.id);
              return (
                <li key={c.id} className={`border-2 p-4 ${unlocked ? "border-line bg-abyss/40" : "border-line/50 bg-abyss/70"}`}>
                  <div className="flex items-center gap-4">
                    <CreatureSvg id={c.id} locked={!unlocked} glow={false} className="w-20 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-display text-[24px] uppercase leading-tight text-foam">
                        {unlocked ? c.name : "???"}
                      </p>
                      <p className="text-[11px] italic text-drift">{unlocked ? c.latin : `Unlocks at a ${c.unlockStreak}-day streak`}</p>
                      {unlocked && (
                        <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-drift">
                          {c.syllabus} · found {new Date(unlocked).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                        </p>
                      )}
                    </div>
                  </div>
                  {unlocked ? (
                    <p className="mt-3 text-[12.5px] leading-relaxed text-foam/85">{c.fact}</p>
                  ) : (
                    <p className="mt-3 text-[12px] text-drift">
                      {Math.max(0, c.unlockStreak - streak)} more {c.unlockStreak - streak === 1 ? "day" : "days"} in a row to go.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </main>
    </>
  );
}
