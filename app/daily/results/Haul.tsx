import { TierIcon } from "@/components/game/TierIcon";
import { TIER_BY_ID, type ItemTier, type TierId } from "@/lib/tiers";

export interface HaulAnswer {
  id: string;
  canonical: string;
  note: string | null;
  count: number;
  tier: TierId;
  points: number;
}

export interface HaulRound {
  position: number;
  prompt: string;
  yourAnswer: string | null;
  yourAnswerId: string | null;
  yourTier: ItemTier | null;
  yourPoints: number;
  othersChose: number;
  answers: HaulAnswer[];
}

export function Haul({ rounds }: { rounds: HaulRound[] }) {
  return (
    <section className="glass mt-4 p-5" aria-labelledby="haul">
      <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-line pb-2">
        <h2 id="haul" className="label-caps text-[13px]">
          The haul
        </h2>
        <p className="text-[11px] uppercase tracking-[0.15em] text-drift">Tap a round for every answer</p>
      </div>
      <ol className="divide-y divide-line/70">
        {rounds.map((r) => {
          const tierHex = r.yourTier && r.yourTier !== "miss" ? TIER_BY_ID[r.yourTier].hex : "#5d739c";
          return (
            <li key={r.position}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-3 outline-offset-4 [&::-webkit-details-marker]:hidden">
                  <span className="w-4 shrink-0 font-display text-[16px] text-drift">{r.position}</span>
                  <TierIcon tier={r.yourTier} size={22} className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] uppercase tracking-[0.14em] text-drift">{r.prompt}</span>
                    <span className="block font-display text-[22px] leading-tight text-foam">
                      {r.yourAnswer ?? <span className="text-drift">no answer</span>}
                    </span>
                    {r.yourAnswer && (
                      <span className="block text-[11px] text-drift">
                        <span className="text-lumen tabular-nums">{r.othersChose.toLocaleString("en-US")}</span> other{" "}
                        {r.othersChose === 1 ? "classmate" : "classmates"} chose this
                      </span>
                    )}
                  </span>
                  <span className="font-display text-[20px] tabular-nums" style={{ color: tierHex }}>
                    {r.yourPoints}
                  </span>
                  <span className="text-[12px] text-drift transition-transform group-open:rotate-90" aria-hidden="true">
                    ›
                  </span>
                </summary>

                <ul className="mb-3 max-h-72 overflow-y-auto border border-line bg-abyss/60 px-3 py-1">
                  {r.answers.map((a) => {
                    const t = TIER_BY_ID[a.tier];
                    const mine = a.id === r.yourAnswerId;
                    return (
                      <li key={a.id} className={`flex items-start gap-2.5 py-2 ${mine ? "text-lumen" : "text-foam"}`}>
                        <TierIcon tier={a.tier} size={16} className="mt-1 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-medium">
                            {a.canonical}
                            {mine && <span className="ml-2 text-[10px] uppercase tracking-[0.15em] text-lumen">yours</span>}
                          </span>
                          {a.note && <span className="block text-[11.5px] leading-snug text-drift">{a.note}</span>}
                          {a.count > 0 && (
                            <span className="block text-[10.5px] text-drift">
                              {a.count} {a.count === 1 ? "pick" : "picks"} today
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-display text-[16px] tabular-nums" style={{ color: t.hex }}>
                          +{a.points}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
