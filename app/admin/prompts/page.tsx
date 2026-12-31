import Link from "next/link";
import { Badge, inputClass, LinkButton, Panel, tdClass, thClass } from "@/components/admin/ui";
import { SUBTOPICS } from "@/content/syllabus";
import { adminDb } from "@/lib/supabase/admin";

interface Row {
  id: string;
  text: string;
  theme: string;
  subtopic: string;
  level: string;
  active: boolean;
  reviewed: boolean;
  prompt_answers: { count: number }[];
}

export default async function PromptsPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; sub?: string; review?: string; inactive?: string; q?: string }>;
}) {
  const sp = await searchParams;
  let query = adminDb()
    .from("prompts")
    .select("id, text, theme, subtopic, level, active, reviewed, prompt_answers(count)")
    .order("subtopic")
    .order("text");
  if (sp.theme) query = query.eq("theme", sp.theme);
  if (sp.sub) query = query.eq("subtopic", sp.sub);
  if (sp.review) query = query.eq("reviewed", false);
  if (!sp.inactive) query = query.eq("active", true);
  if (sp.q) query = query.ilike("text", `%${sp.q}%`);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <Panel title={`Rarity prompts (${rows.length})`} actions={<LinkButton href="/admin/prompts/new" tone="primary">+ New prompt</LinkButton>}>
      <form className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Search prompt text…" className={inputClass} />
        <select name="theme" defaultValue={sp.theme ?? ""} className={inputClass}>
          <option value="">All themes</option>
          {["A", "B", "C", "D"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select name="sub" defaultValue={sp.sub ?? ""} className={inputClass}>
          <option value="">All subtopics</option>
          {SUBTOPICS.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code} {s.title}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-[12.5px] text-foam/85">
          <input type="checkbox" name="review" value="1" defaultChecked={!!sp.review} /> Needs review
        </label>
        <label className="flex items-center gap-1.5 text-[12.5px] text-foam/85">
          <input type="checkbox" name="inactive" value="1" defaultChecked={!!sp.inactive} /> Show inactive
        </label>
        <button className="border border-line px-3 text-[12.5px] text-foam hover:border-drift">Filter</button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={thClass}>Prompt</th>
              <th className={thClass}>Subtopic</th>
              <th className={thClass}>Level</th>
              <th className={thClass}>Answers</th>
              <th className={thClass}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const n = r.prompt_answers[0]?.count ?? 0;
              return (
                <tr key={r.id} className="hover:bg-shallow/50">
                  <td className={tdClass}>
                    <Link href={`/admin/prompts/${r.id}`} className="text-foam hover:text-lumen">
                      {r.text}
                    </Link>
                  </td>
                  <td className={`${tdClass} whitespace-nowrap text-drift`}>{r.subtopic}</td>
                  <td className={tdClass}>{r.level}</td>
                  <td className={`${tdClass} tabular-nums ${n < 10 ? "text-coral" : ""}`}>{n}</td>
                  <td className={`${tdClass} space-x-1 whitespace-nowrap`}>
                    {!r.reviewed && <Badge tone="warn">Review</Badge>}
                    {!r.active && <Badge tone="off">Inactive</Badge>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
