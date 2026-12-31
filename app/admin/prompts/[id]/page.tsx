import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Field, inputClass, Notice, Panel, tdClass, thClass } from "@/components/admin/ui";
import { SUBTOPICS } from "@/content/syllabus";
import { joinList } from "@/lib/admin";
import { adminDb } from "@/lib/supabase/admin";
import { PRIOR_SHARE } from "@/lib/tiers";
import { appToday } from "@/lib/time";
import { deleteAnswer, rescorePrompt, saveAnswer, saveNearMisses, updatePrompt } from "../actions";

interface Answer {
  id: string;
  canonical: string;
  aliases: string[];
  exact_aliases: string[];
  exact_only: boolean;
  prior_popularity: number;
  note: string | null;
}

export default async function PromptEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const { id } = await params;
  const { msg, err } = await searchParams;
  const db = adminDb();
  const today = appToday();

  const [{ data: prompt }, { data: answersRaw }, { data: nm }, { data: picks }] = await Promise.all([
    db.from("prompts").select("*").eq("id", id).maybeSingle(),
    db.from("prompt_answers").select("*").eq("prompt_id", id).order("prior_popularity", { ascending: false }).order("canonical"),
    db.from("prompt_near_misses").select("text").eq("prompt_id", id).order("text"),
    db.from("daily_run_items").select("answer_id, daily_runs!inner(date)").eq("prompt_id", id).not("answer_id", "is", null),
  ]);
  if (!prompt) notFound();
  const answers = (answersRaw ?? []) as Answer[];

  const allTime = new Map<string, number>();
  const todayCount = new Map<string, number>();
  for (const p of (picks ?? []) as unknown as { answer_id: string; daily_runs: { date: string } }[]) {
    allTime.set(p.answer_id, (allTime.get(p.answer_id) ?? 0) + 1);
    if (p.daily_runs.date === today) todayCount.set(p.answer_id, (todayCount.get(p.answer_id) ?? 0) + 1);
  }
  const totalPicks = [...allTime.values()].reduce((a, b) => a + b, 0);

  return (
    <div className="grid gap-4">
      <p className="text-[12.5px]">
        <Link href="/admin/prompts" className="text-drift hover:text-foam">
          ← All prompts
        </Link>
      </p>
      {msg && <Notice>{msg}</Notice>}
      {err && <Notice tone="error">{err}</Notice>}

      <Panel title="Prompt">
        <form action={updatePrompt.bind(null, id)} className="grid gap-3">
          <Field label="Prompt text">
            <input name="text" defaultValue={prompt.text} required className={inputClass} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Subtopic">
              <select name="subtopic" defaultValue={prompt.subtopic} className={inputClass}>
                {SUBTOPICS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} {s.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Level">
              <select name="level" defaultValue={prompt.level} className={inputClass}>
                <option>SL</option>
                <option>HL</option>
              </select>
            </Field>
            <label className="flex items-center gap-2 pt-5 text-[13px]">
              <input type="checkbox" name="active" defaultChecked={prompt.active} /> Active (can be picked for daily sets)
            </label>
            <label className="flex items-center gap-2 pt-5 text-[13px]">
              <input type="checkbox" name="reviewed" defaultChecked={prompt.reviewed} /> Reviewed
            </label>
          </div>
          <div>
            <Button tone="primary">Save prompt</Button>
          </div>
        </form>
      </Panel>

      <Panel title={`Answers (${answers.length})`}>
        <p className="mb-2 text-[12px] text-drift">
          Aliases: other spellings, comma-separated (typos of 5+ letters are forgiven). Exact aliases: abbreviations and
          formulas that must match exactly (ATP, CO2). Popularity 1 = obscure (starting share{" "}
          {Math.round(PRIOR_SHARE[1] * 1000) / 10}%) … 5 = everyone says it ({PRIOR_SHARE[5] * 100}%).
          {totalPicks > 0 && ` Picked ${totalPicks} times in total.`}
        </p>
        {answers.length < 10 && <p className="mb-2 text-[12.5px] text-coral">Fewer than 10 answers: aim for 15+.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead>
              <tr>
                <th className={thClass}>Answer</th>
                <th className={thClass}>Aliases</th>
                <th className={thClass}>Exact aliases</th>
                <th className={thClass}>Pop.</th>
                <th className={thClass}>Note</th>
                <th className={thClass}>Picks</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody>
              {answers.map((a) => (
                <AnswerRow key={a.id} promptId={id} answer={a} today={todayCount.get(a.id) ?? 0} all={allTime.get(a.id) ?? 0} />
              ))}
              <AnswerRow promptId={id} answer={null} today={0} all={0} />
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        <Panel title="Near-misses">
          <form action={saveNearMisses.bind(null, id)} className="grid gap-2">
            <p className="text-[12px] text-drift">
              Known wrong answers that look like right ones (e.g. &quot;meiosis&quot; for mitosis). Typos never fuzzy-match onto
              these.
            </p>
            <textarea
              name="near_misses"
              rows={4}
              defaultValue={(nm ?? []).map((n) => n.text).join(", ")}
              className={inputClass}
            />
            <div>
              <Button tone="primary">Save near-misses</Button>
            </div>
          </form>
        </Panel>
        <Panel title="Re-score a day">
          <form action={rescorePrompt.bind(null, id)} className="grid gap-2">
            <p className="text-[12px] text-drift">
              After adding an answer or alias, re-score so players who typed it that day get credit. Scores are replayed in
              the order players answered.
            </p>
            <input type="date" name="date" defaultValue={today} className={inputClass} required />
            <div>
              <Button tone="danger">Re-score</Button>
            </div>
          </form>
        </Panel>
      </div>
    </div>
  );
}

function AnswerRow({ promptId, answer, today, all }: { promptId: string; answer: Answer | null; today: number; all: number }) {
  const formId = `ans-${answer?.id ?? "new"}`;
  return (
    <tr className={answer ? "" : "bg-shallow/40"}>
      <td className={tdClass}>
        <form id={formId} action={saveAnswer.bind(null, promptId, answer?.id ?? null)} />
        <input
          form={formId}
          name="canonical"
          defaultValue={answer?.canonical}
          placeholder={answer ? undefined : "+ new answer"}
          required
          className={inputClass}
        />
        <label className="mt-1 flex items-center gap-1 text-[11px] text-drift">
          <input form={formId} type="checkbox" name="exact_only" defaultChecked={answer?.exact_only} /> exact only
        </label>
      </td>
      <td className={tdClass}>
        <textarea form={formId} name="aliases" rows={2} defaultValue={joinList(answer?.aliases)} className={inputClass} />
      </td>
      <td className={tdClass}>
        <input form={formId} name="exact_aliases" defaultValue={joinList(answer?.exact_aliases)} className={inputClass} />
      </td>
      <td className={tdClass}>
        <select form={formId} name="prior" defaultValue={answer?.prior_popularity ?? 2} className={`${inputClass} !w-14`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </td>
      <td className={tdClass}>
        <input form={formId} name="note" defaultValue={answer?.note ?? ""} className={inputClass} />
      </td>
      <td className={`${tdClass} whitespace-nowrap text-[12px] tabular-nums text-drift`}>
        {answer ? (
          <>
            {all} <span className="text-[10.5px]">all</span>
            {today > 0 && <Badge tone="ok">{today} today</Badge>}
          </>
        ) : null}
      </td>
      <td className={`${tdClass} whitespace-nowrap`}>
        <Button form={formId} tone="primary" type="submit">
          {answer ? "Save" : "Add"}
        </Button>{" "}
        {answer && (
          <form action={deleteAnswer.bind(null, promptId, answer.id)} className="inline">
            <Button tone="danger" type="submit" aria-label={`Delete ${answer.canonical}`}>
              ✕
            </Button>
          </form>
        )}
      </td>
    </tr>
  );
}
