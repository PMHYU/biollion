import { Badge, Button, inputClass, Notice, Panel, tdClass, thClass } from "@/components/admin/ui";
import { adminDb } from "@/lib/supabase/admin";
import { appToday, effectiveStreak } from "@/lib/time";
import { renamePlayer, resetStreak, setBanned } from "./actions";

interface Player {
  id: string;
  nickname: string;
  is_admin: boolean;
  is_banned: boolean;
  current_streak: number;
  best_streak: number;
  last_daily_date: string | null;
  created_at: string;
  daily_runs: { count: number }[];
}

export default async function PlayersPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string; q?: string }> }) {
  const sp = await searchParams;
  let query = adminDb()
    .from("profiles")
    .select("id, nickname, is_admin, is_banned, current_streak, best_streak, last_daily_date, created_at, daily_runs(count)")
    .order("created_at", { ascending: false });
  if (sp.q) query = query.ilike("nickname", `%${sp.q}%`);
  const { data } = await query;
  const players = (data ?? []) as unknown as Player[];
  const today = appToday();

  return (
    <div className="grid gap-4">
      {sp.msg && <Notice>{sp.msg}</Notice>}
      {sp.err && <Notice tone="error">{sp.err}</Notice>}
      <Panel title={`Players (${players.length})`}>
        <form className="mb-3 flex gap-2">
          <input name="q" defaultValue={sp.q} placeholder="Search nickname…" className={`${inputClass} max-w-xs`} />
          <button className="border border-line px-3 text-[12.5px] text-foam hover:border-drift">Search</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr>
                <th className={thClass}>Nickname</th>
                <th className={thClass}>Joined</th>
                <th className={thClass}>Dives</th>
                <th className={thClass}>Streak</th>
                <th className={thClass}>Best</th>
                <th className={thClass}>Last dive</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id} className={p.is_banned ? "opacity-60" : ""}>
                  <td className={tdClass}>
                    <form action={renamePlayer.bind(null, p.id)} className="flex gap-1">
                      <input name="nickname" defaultValue={p.nickname} className={`${inputClass} !w-36`} aria-label={`Nickname of ${p.nickname}`} />
                      <Button className="!px-2 !py-1 text-[11.5px]">Rename</Button>
                    </form>
                    <div className="mt-1 space-x-1">
                      {p.is_admin && <Badge tone="warn">Admin</Badge>}
                      {p.is_banned && <Badge tone="off">Banned</Badge>}
                    </div>
                  </td>
                  <td className={`${tdClass} whitespace-nowrap text-drift`}>
                    {new Date(p.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </td>
                  <td className={`${tdClass} tabular-nums`}>{p.daily_runs[0]?.count ?? 0}</td>
                  <td className={`${tdClass} tabular-nums`}>{effectiveStreak(p.current_streak, p.last_daily_date, today)}</td>
                  <td className={`${tdClass} tabular-nums`}>{p.best_streak}</td>
                  <td className={`${tdClass} whitespace-nowrap text-drift`}>{p.last_daily_date ?? "—"}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    <form action={resetStreak.bind(null, p.id)} className="inline">
                      <Button className="!px-2 !py-1 text-[11.5px]">Reset streak</Button>
                    </form>{" "}
                    {!p.is_admin && (
                      <form action={setBanned.bind(null, p.id, !p.is_banned)} className="inline">
                        <Button tone={p.is_banned ? "primary" : "danger"} className="!px-2 !py-1 text-[11.5px]">
                          {p.is_banned ? "Unban" : "Ban"}
                        </Button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
