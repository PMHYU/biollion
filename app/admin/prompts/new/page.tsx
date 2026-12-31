import { Button, Field, inputClass, Notice, Panel } from "@/components/admin/ui";
import { SUBTOPICS } from "@/content/syllabus";
import { createPrompt } from "../actions";

export default async function NewPromptPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  return (
    <Panel title="New rarity prompt">
      {err && <Notice tone="error">{err}</Notice>}
      <form action={createPrompt} className="mt-3 grid max-w-2xl gap-3">
        <Field label="Prompt" hint='Shapes with many valid answers work best, e.g. "Name a…".'>
          <input name="text" required className={inputClass} placeholder="Name a hormone in the human body" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subtopic">
            <select name="subtopic" className={inputClass} required>
              {SUBTOPICS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} {s.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Level">
            <select name="level" className={inputClass}>
              <option>SL</option>
              <option>HL</option>
            </select>
          </Field>
        </div>
        <div>
          <Button tone="primary" type="submit">
            Create and add answers →
          </Button>
        </div>
      </form>
    </Panel>
  );
}
