import Link from "next/link";
import { Button, inputClass, Notice, Panel } from "@/components/admin/ui";
import { normalize } from "@/lib/matching";
import { adminDb } from "@/lib/supabase/admin";
import { addAsAlias, addAsAnswer, dismissText, rescoreDates } from "./actions";

interface Rejected {
  raw_text: string;
  prompt_id: string;
  created_at: string;
  run_id: string;
  prompts: { text: string } | null;
  daily_runs: { date: string } | null;
}

interface Group {
  promptId: string;
  promptText: string;
  key: string;
  display: string;
  count: number;
  players: number;
  dates: string[];
}

const MAX_GROUPS = 120;

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; err?: string; prompt?: string }>;
}) {
  const sp = await searchParams;
  const db = adminDb();
  let q = db
    .from("daily_submissions")
    .select("raw_text, prompt_id, created_at, run_id, prompts(text), daily_runs(date)")
    .eq("accepted", false)
    .is("answer_id", null)
    .order("created_at", { ascending: false })
    .limit(20000);
  if (sp.prompt) q = q.eq("prompt_id", sp.prompt);
  const [{ data }, { data: dismissed }] = await Promise.all([q, db.from("inbox_dismissed").select("prompt_id, text_key")]);
  const hidden = new Set((dismissed ?? []).map((d) => `${d.prompt_id}|${d.text_key}`));

  const groups = new Map<string, Group & { spellings: Map<string, number>; runs: Set<string>; dateSet: Set<string> }>();
  for (const r of (data ?? []) as unknown as Rejected[]) {
    const key = normalize(r.raw_text);
    if (!key || hidden.has(`${r.prompt_id}|${key}`)) continue;
    const id = `${r.prompt_id}|${key}`;
    const g = groups.get(id) ?? {
      promptId: r.prompt_id,
      promptText: r.prompts?.text ?? "?",
      key,
      display: r.raw_text,
      count: 0,
      players: 0,
      dates: [],
      spellings: new Map<string, number>(),
      runs: new Set<string>(),
      dateSet: new Set<string>(),
    };
    g.count++;
    g.runs.add(r.run_id);
    if (r.daily_runs?.date) g.dateSet.add(r.daily_runs.date);
    g.spellings.set(r.raw_text.trim(), (g.spellings.get(r.raw_text.trim()) ?? 0) + 1);
    groups.set(id, g);
  }
  const list = [...groups.values()]
    .map((g) => ({
      ...g,
      players: g.runs.size,
      dates: [...g.dateSet].sort(),
      display: [...g.spellings].sort((a, b) => b[1] - a[1])[0][0],
    }))
    .sort((a, b) => b.players - a.players || b.count - a.count)
    .slice(0, MAX_GROUPS);

  const promptIds = [...new Set(list.map((g) => g.promptId))];
  const { data: answers } = promptIds.length
    ? await db.from("prompt_answers").select("id, canonical, prompt_id").in("prompt_id", promptIds).order("canonical")
    : { data: [] };
  const answersByPrompt = new Map<string, { id: string; canonical: string }[]>();
  for (const a of answers ?? []) {
    const arr = answersByPrompt.get(a.prompt_id) ?? [];
    arr.push(a);
    answersByPrompt.set(a.prompt_id, arr);
  }

  return (
    <div className="grid gap-4">
      {sp.msg && <Notice>{sp.msg}</Notice>}
      {sp.err && <Notice tone="error">{sp.err}</Notice>}
      <Panel title={`Unrecognised answers (${list.length})`}>
        <p className="mb-3 text-[12.5px] text-drift">
          What players typed that wasn&apos;t accepted, grouped by prompt and spelling, most common first. If it&apos;s a valid
          answer, add it (as a new answer or another spelling of one). The days it was typed are re-scored automatically.
          {sp.prompt && (
            <>
              {" "}
              <Link href="/admin/inbox" className="text-lumen underline">
                Show all prompts
              </Link>
            </>
          )}
        </p>
        {list.length === 0 ? (
          <p className="text-[13px] text-foam/80">Nothing waiting. Every attempt so far was recognised or dismissed.</p>
        ) : (
          <ul className="divide-y divide-line/70">
            {list.map((g) => {
              const dates = JSON.stringify(g.dates);
              return (
                <li key={`${g.promptId}|${g.key}`} className="grid gap-2 py-3 lg:grid-cols-[1fr_auto]">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-drift">
                      <Link href={`/admin/prompts/${g.promptId}`} className="hover:text-foam">
                        {g.promptText}
                      </Link>{" "}
                      ·{" "}
                      <Link href={`/admin/inbox?prompt=${g.promptId}`} className="hover:text-foam">
                        only this prompt
                      </Link>
                    </p>
                    <p className="font-display text-[24px] leading-tight text-foam">“{g.display}”</p>
                    <p className="text-[12px] text-drift">
                      {g.players} {g.players === 1 ? "player" : "players"} · {g.count} {g.count === 1 ? "attempt" : "attempts"} ·{" "}
                      {g.dates.join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <form action={addAsAnswer.bind(null, g.promptId, g.display, dates)} className="flex gap-1">
                      <input name="canonical" defaultValue={g.display} className={`${inputClass} !w-40`} aria-label="Answer name" />
                      <select name="prior" defaultValue="2" className={`${inputClass} !w-14`} aria-label="Popularity">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                      <Button tone="primary">Add as answer</Button>
                    </form>
                    <form action={addAsAlias.bind(null, g.promptId, g.display, dates)} className="flex gap-1">
                      <select name="answer_id" className={`${inputClass} !w-44`} aria-label="Alias of" defaultValue="">
                        <option value="" disabled>
                          Alias of…
                        </option>
                        {(answersByPrompt.get(g.promptId) ?? []).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.canonical}
                          </option>
                        ))}
                      </select>
                      <Button tone="primary">Add alias</Button>
                    </form>
                    <form action={rescoreDates.bind(null, g.promptId, dates)}>
                      <Button>Re-score</Button>
                    </form>
                    <form action={dismissText.bind(null, g.promptId, g.key)}>
                      <Button tone="danger">Dismiss</Button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
