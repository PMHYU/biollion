import { Button, Field, inputClass } from "@/components/admin/ui";
import { SUBTOPICS } from "@/content/syllabus";
import { joinList } from "@/lib/admin";

export interface StudyRow {
  id: string;
  question: string;
  subtopic: string;
  level: "SL" | "HL";
  answer_canonical: string;
  aliases: string[];
  exact_aliases: string[];
  exact_only: boolean;
  near_misses: string[];
  explanation: string;
  active: boolean;
  reviewed: boolean;
}

export function StudyForm({ action, row }: { action: (fd: FormData) => void; row?: StudyRow }) {
  return (
    <form action={action} className="grid gap-3">
      <Field label="Question" hint="One clear target term; avoid answers that are long phrases or lists.">
        <textarea name="question" rows={2} required defaultValue={row?.question} className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field label="Subtopic">
          <select name="subtopic" defaultValue={row?.subtopic} className={inputClass}>
            {SUBTOPICS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} {s.title}
                {s.hlOnly ? " (HL)" : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Level">
          <select name="level" defaultValue={row?.level ?? "SL"} className={inputClass}>
            <option>SL</option>
            <option>HL</option>
          </select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Answer">
          <input name="answer" required defaultValue={row?.answer_canonical} className={inputClass} />
        </Field>
        <Field label="Aliases" hint="Comma-separated spellings/synonyms.">
          <input name="aliases" defaultValue={joinList(row?.aliases)} className={inputClass} />
        </Field>
        <Field label="Exact aliases" hint="Abbreviations/formulas: exact match only.">
          <input name="exact_aliases" defaultValue={joinList(row?.exact_aliases)} className={inputClass} />
        </Field>
      </div>
      <Field label="Near-misses" hint="Wrong answers that look close (comma-separated).">
        <input name="near_misses" defaultValue={joinList(row?.near_misses)} className={inputClass} />
      </Field>
      <Field label="Explanation" hint="1–3 sentences, shown after answering.">
        <textarea name="explanation" rows={3} required defaultValue={row?.explanation} className={inputClass} />
      </Field>
      <div className="flex flex-wrap gap-5 text-[13px]">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="exact_only" defaultChecked={row?.exact_only} /> Exact match only
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="active" defaultChecked={row?.active ?? true} /> Active
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="reviewed" defaultChecked={row?.reviewed ?? true} /> Reviewed
        </label>
      </div>
      <div>
        <Button tone="primary">{row ? "Save question" : "Create question"}</Button>
      </div>
    </form>
  );
}
