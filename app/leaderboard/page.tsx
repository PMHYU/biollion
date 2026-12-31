import type { Metadata } from "next";
import Link from "next/link";
import { Ocean } from "@/components/ocean/Ocean";
import { getProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { getRun } from "@/lib/daily-server";
import { formatDepth } from "@/lib/depth";
import { getBoard, type BoardTab } from "@/lib/leaderboard";
import { TIER_BY_ID } from "@/lib/tiers";
import { appToday } from "@/lib/time";

export const metadata: Metadata = { title: `Leaderboard · ${APP_NAME}` };
export const dynamic = "force-dynamic";

const TABS: { id: BoardTab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "all", label: "All time" },
  { id: "streak", label: "Best streak" },
];

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: rawTab } = await searchParams;
  const tab = (TABS.find((t) => t.id === rawTab)?.id ?? "today") as BoardTab;
  const today = appToday();
  const [profile, rows] = await Promise.all([getProfile(), getBoard(tab, today, 100)]);
  const playedToday = profile ? Boolean((await getRun(profile.id, today))?.run.finished_at) : false;

  return (
    <>
      <Ocean depth={2600} labels={false} />
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
        <div className="glass p-5">
          <Link href="/" className="font-display text-[15px] uppercase tracking-[0.25em] text-drift hover:text-foam">
            ← Home
          </Link>
          <h1 className="mt-3 font-display text-[40px] uppercase leading-none tracking-[0.06em] text-foam glow-text">
            Leaderboard
          </h1>

          <nav className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Leaderboard periods">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={`/leaderboard?tab=${t.id}`}
                aria-current={t.id === tab ? "page" : undefined}
                className={`border-2 py-1.5 text-center font-display text-[17px] uppercase tracking-[0.12em] ${
                  t.id === tab ? "border-lumen bg-lumen/15 text-lumen" : "border-line text-drift hover:text-foam"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>

          {tab === "today" && !playedToday && (
            <p className="mt-4 text-[13px] text-foam/80">
              Answers stay hidden until you&apos;ve finished today&apos;s dive.{" "}
              <Link href="/daily" className="text-lumen underline">
                Dive now →
              </Link>
            </p>
          )}

          {rows.length === 0 ? (
            <p className="mt-5 text-[14px] text-foam/75">Nobody here yet. Be the first!</p>
          ) : (
            <ol className="mt-4 divide-y divide-line/70">
              {rows.map((row, i) => (
                <li
                  key={row.userId}
                  className={`flex items-center justify-between gap-3 py-2 ${row.userId === profile?.id ? "text-lumen" : "text-foam"}`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-7 shrink-0 font-display text-[18px] text-drift tabular-nums">{i + 1}</span>
                    <span className="truncate text-[14px]">{row.nickname}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    {row.tiers && (
                      <span className="hidden gap-0.5 sm:flex" aria-hidden="true">
                        {row.tiers.map((t, j) => (
                          <span
                            key={j}
                            className="h-2.5 w-2.5"
                            style={{ background: t && t !== "miss" ? TIER_BY_ID[t].hex : "#1b2c47" }}
                          />
                        ))}
                      </span>
                    )}
                    {row.detail && <span className="text-[11px] text-drift">{row.detail}</span>}
                    <span className="font-display text-[20px] tabular-nums">
                      {tab === "streak" ? `${row.value} ${row.value === 1 ? "day" : "days"}` : formatDepth(row.value)}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </main>
    </>
  );
}
