import Link from "next/link";
import { Notice, Panel } from "@/components/admin/ui";
import { createStudyQuestion } from "../actions";
import { StudyForm } from "../StudyForm";

export default async function NewStudyPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  return (
    <div className="grid gap-4">
      <p className="text-[12.5px]">
        <Link href="/admin/study" className="text-drift hover:text-foam">
          ← All study questions
        </Link>
      </p>
      {err && <Notice tone="error">{err}</Notice>}
      <Panel title="New study question">
        <StudyForm action={createStudyQuestion} />
      </Panel>
    </div>
  );
}
