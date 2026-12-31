import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Notice, Panel } from "@/components/admin/ui";
import { adminDb } from "@/lib/supabase/admin";
import { deleteStudyQuestion, updateStudyQuestion } from "../actions";
import { StudyForm, type StudyRow } from "../StudyForm";

export default async function EditStudyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string; err?: string }>;
}) {
  const { id } = await params;
  const { msg, err } = await searchParams;
  const db = adminDb();
  const [{ data: row }, { data: attempts }] = await Promise.all([
    db.from("study_questions").select("*").eq("id", id).maybeSingle(),
    db.from("study_attempts").select("correct, raw_text").eq("question_id", id).order("created_at", { ascending: false }).limit(500),
  ]);
  if (!row) notFound();
  const n = attempts?.length ?? 0;
  const right = attempts?.filter((a) => a.correct).length ?? 0;
  const wrongTexts = new Map<string, number>();
  for (const a of attempts ?? []) if (!a.correct && a.raw_text) wrongTexts.set(a.raw_text.toLowerCase(), (wrongTexts.get(a.raw_text.toLowerCase()) ?? 0) + 1);
  const topWrong = [...wrongTexts].sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <div className="grid gap-4">
      <p className="text-[12.5px]">
        <Link href="/admin/study" className="text-drift hover:text-foam">
          ← All study questions
        </Link>
      </p>
      {msg && <Notice>{msg}</Notice>}
      {err && <Notice tone="error">{err}</Notice>}
      <Panel title="Edit study question">
        <StudyForm action={updateStudyQuestion.bind(null, id)} row={row as StudyRow} />
      </Panel>
      <Panel title="How players did">
        <p className="text-[13px] text-foam/85">
          {n ? `${right}/${n} correct (${Math.round((right / n) * 100)}%).` : "Nobody has answered this yet."}
        </p>
        {topWrong.length > 0 && (
          <p className="mt-1 text-[12.5px] text-drift">
            Common wrong answers (add valid ones as aliases): {topWrong.map(([t, c]) => `${t} (${c})`).join(", ")}
          </p>
        )}
      </Panel>
      <form action={deleteStudyQuestion.bind(null, id)}>
        <Button tone="danger">Delete question</Button>
      </form>
    </div>
  );
}
