import type { Metadata } from "next";
import Link from "next/link";
import { Ocean } from "@/components/ocean/Ocean";
import { SUBTOPICS, THEMES, type Theme } from "@/content/syllabus";
import { requireProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { adminDb } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: `Study progress · ${APP_NAME}` };

interface Row {
  question_id: string;
  correct: boolean;
  study_questions: { subtopic: string } | null;
}

const MIN_FOR_WEAKEST = 3;

export default async function ProgressPage() {
  const profile = await requireProfile("/study/progress");
  const { data } = await adminDb()
    .from("study_attempts")
    .select("question_id, correct, study_questions(subtopic)")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(5000);
  const rows = (data ?? []) as unknown as Row[];

  const stats = new Map<string, { n: number; correct: number }>();
  const latest = new Map<string, { correct: boolean; subtopic: string }>();
  for (const r of rows) {
    const sub = r.study_questions?.subtopic;
    if (!sub) continue;
    const s = stats.get(sub) ?? { n: 0, correct: 0 };
    s.n++;
    if (r.correct) s.correct++;
    stats.set(sub, s);
    if (!latest.has(r.question_id)) latest.set(r.question_id, { correct: r.correct, subtopic: sub });
  }
  const toRetry = [...latest.values()].filter((l) => !l.correct).length;
  const total = rows.length;
  const totalCorrect = rows.filter((r) => r.correct).length;

  const weakest = [...stats]
    .filter(([, s]) => s.n >= MIN_FOR_WEAKEST)
    .sort((a, b) => a[1].correct / a[1].n - b[1].correct / b[1].n)
    .slice(0, 5);

  return (
    <>
      <Ocean depth={900} labels={false} />
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
        <div className="glass p-5">
          <div className="flex items-center justify-between">
            <Link href="/study" className="font-display text-[15px] uppercase tracking-[0.25em] text-drift hover:text-foam">
              ← Study dive
            </Link>
          </div>
          <h1 className="mt-3 font-display text-[40px] uppercase leading-none tracking-[0.06em] text-foam glow-text">
            My progress
          </h1>

          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            <Stat label="Answered" value={String(total)} />
            <Stat label="Accuracy" value={total ? `${Math.round((totalCorrect / total) * 100)}%` : "–"} />
            <Stat label="To retry" value={String(toRetry)} />
          </dl>

          {toRetry > 0 && (
            <Link
              href="/study/play?themes=ABCD&level=HL&wrong=1"
              className="mt-3 block border-2 border-coral bg-coral/20 py-2 text-center font-display text-[20px] uppercase tracking-[0.15em] text-coral hover:bg-coral/30"
            >
              Retry my {toRetry} wrong {toRetry === 1 ? "question" : "questions"}
            </Link>
          )}

          {total === 0 ? (
            <p className="mt-5 text-[14px] text-foam/80">
              No answers yet. <Link href="/study" className="text-lumen underline">Start a study dive</Link> and your
              accuracy per subtopic will show up here.
            </p>
          ) : (
            <>
              <section className="mt-6" aria-labelledby="weakest">
                <h2 id="weakest" className="label-caps text-[13px]">
                  Weakest topics
                </h2>
                {weakest.length ? (
                  <ul className="mt-2 space-y-2">
                    {weakest.map(([code, s]) => (
                      <li key={code}>
                        <SubtopicRow code={code} n={s.n} correct={s.correct} practise />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[13px] text-foam/70">
                    Answer at least {MIN_FOR_WEAKEST} questions in a subtopic to see it ranked here.
                  </p>
                )}
              </section>

              {(Object.keys(THEMES) as Theme[]).map((theme) => {
                const subs = SUBTOPICS.filter((s) => s.theme === theme && stats.has(s.code));
                if (!subs.length) return null;
                return (
                  <section key={theme} className="mt-6" aria-labelledby={`theme-${theme}`}>
                    <h2 id={`theme-${theme}`} className="label-caps text-[13px]">
                      {theme}: {THEMES[theme]}
                    </h2>
                    <ul className="mt-2 space-y-2">
                      {subs.map((s) => {
                        const st = stats.get(s.code)!;
                        return (
                          <li key={s.code}>
                            <SubtopicRow code={s.code} n={st.n} correct={st.correct} />
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </>
          )}
        </div>
      </main>
    </>
  );
}

function SubtopicRow({ code, n, correct, practise }: { code: string; n: number; correct: number; practise?: boolean }) {
  const pct = Math.round((correct / n) * 100);
  const title = SUBTOPICS.find((s) => s.code === code)?.title ?? code;
  const color = pct >= 80 ? "bg-tier-schooler" : pct >= 50 ? "bg-tier-mrharts" : "bg-tier-rare";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-foam">
          <span className="font-medium">{code}</span> {title}
        </span>
        <span className="shrink-0 tabular-nums text-drift">
          {correct}/{n} · {pct}%
          {practise && (
            <Link
              href={`/study/play?themes=${code[0]}&sub=${code}&level=HL`}
              className="ml-2 text-lumen underline-offset-4 hover:underline"
            >
              practise
            </Link>
          )}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-line bg-abyss/50 px-2 py-2">
      <dt className="label-caps text-[11px]">{label}</dt>
      <dd className="mt-1 font-display text-[26px] tabular-nums text-lumen">{value}</dd>
    </div>
  );
}
