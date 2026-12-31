import Link from "next/link";
import { Badge, LinkButton, Panel } from "@/components/admin/ui";
import { getOrCreateDailySet } from "@/lib/daily-server";
import { adminDb } from "@/lib/supabase/admin";
import { appToday, diveNumber } from "@/lib/time";

type CountQuery = ReturnType<ReturnType<ReturnType<typeof adminDb>["from"]>["select"]>;

async function count(table: string, filter: (q: CountQuery) => CountQuery = (q) => q) {
  const { count: n } = await filter(adminDb().from(table).select("*", { count: "exact", head: true }));
  return n ?? 0;
}

export default async function AdminHome() {
  const today = appToday();
  const db = adminDb();
  const [players, prompts, promptsReview, study, studyReview, divesToday, rejected] = await Promise.all([
    count("profiles"),
    count("prompts", (q) => q.eq("active", true)),
    count("prompts", (q) => q.eq("reviewed", false)),
    count("study_questions", (q) => q.eq("active", true)),
    count("study_questions", (q) => q.eq("reviewed", false)),
    count("daily_runs", (q) => q.eq("date", today).not("finished_at", "is", null)),
    count("daily_submissions", (q) => q.eq("accepted", false).is("answer_id", null)),
  ]);
  const setIds = await getOrCreateDailySet(today);
  const { data: setPrompts } = await db.from("prompts").select("id, text, subtopic").in("id", setIds);
  const byId = new Map((setPrompts ?? []).map((p) => [p.id, p]));

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Players" value={players} href="/admin/players" />
        <Stat label={`Dives today (#${diveNumber(today)})`} value={divesToday} href="/leaderboard" />
        <Stat label="Active prompts" value={prompts} href="/admin/prompts" note={`${promptsReview} need review`} />
        <Stat label="Study questions" value={study} href="/admin/study" note={`${studyReview} need review`} />
      </div>

      {(promptsReview > 0 || studyReview > 0) && (
        <Panel>
          <p className="text-[13px] text-foam/85">
            <Badge tone="warn">Needs review</Badge> The seeded content was AI-generated. Check it before relying on it:{" "}
            <Link href="/admin/prompts?review=1" className="text-lumen underline">
              {promptsReview} prompts
            </Link>{" "}
            and{" "}
            <Link href="/admin/study?review=1" className="text-lumen underline">
              {studyReview} study questions
            </Link>{" "}
            are still marked unreviewed.
          </p>
        </Panel>
      )}

      <Panel title="Today's prompts" actions={<LinkButton href="/admin/schedule">Schedule</LinkButton>}>
        <ol className="space-y-1 text-[13px]">
          {setIds.map((id, i) => (
            <li key={id}>
              <span className="text-drift">{i + 1}.</span>{" "}
              <Link href={`/admin/prompts/${id}`} className="text-foam hover:text-lumen">
                {byId.get(id)?.text}
              </Link>{" "}
              <span className="text-[11px] text-drift">{byId.get(id)?.subtopic}</span>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="Unrecognised answers" actions={<LinkButton href="/admin/inbox">Open inbox</LinkButton>}>
        <p className="text-[13px] text-foam/85">
          {rejected} rejected attempts so far. The inbox groups them so you can add missing answers and re-score.
        </p>
      </Panel>
    </div>
  );
}

function Stat({ label, value, href, note }: { label: string; value: number; href: string; note?: string }) {
  return (
    <Link href={href} className="border border-line bg-shallow/60 p-3 hover:border-drift/60">
      <p className="text-[11px] uppercase tracking-[0.12em] text-drift">{label}</p>
      <p className="font-display text-[34px] leading-none text-lumen tabular-nums">{value}</p>
      {note && <p className="text-[11px] text-drift">{note}</p>}
    </Link>
  );
}
