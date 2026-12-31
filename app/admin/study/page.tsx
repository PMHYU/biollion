import Link from "next/link";
import { Badge, Button, inputClass, LinkButton, Notice, Panel, tdClass, thClass } from "@/components/admin/ui";
import { SUBTOPICS } from "@/content/syllabus";
import { adminDb } from "@/lib/supabase/admin";
import { markReviewed } from "./actions";

interface Row {
  id: string;
  question: string;
  subtopic: string;
  level: string;
  answer_canonical: string;
  active: boolean;
  reviewed: boolean;
}

export default async function StudyAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; sub?: string; level?: string; review?: string; inactive?: string; q?: string; msg?: string }>;
}) {
  const sp = await searchParams;
  let query = adminDb()
    .from("study_questions")
    .select("id, question, subtopic, level, answer_canonical, active, reviewed")
    .order("subtopic")
    .order("question")
    .limit(1000);
  if (sp.theme) query = query.eq("theme", sp.theme);
  if (sp.sub) query = query.eq("subtopic", sp.sub);
  if (sp.level) query = query.eq("level", sp.level);
  if (sp.review) query = query.eq("reviewed", false);
  if (!sp.inactive) query = query.eq("active", true);
  if (sp.q) query = query.or(`question.ilike.%${sp.q.replace(/[,()%]/g, " ")}%,answer_canonical.ilike.%${sp.q.replace(/[,()%]/g, " ")}%`);
  const { data } = await query;
  const rows = (data ?? []) as Row[];

  return (
    <div className="grid gap-4">
      {sp.msg && <Notice>{sp.msg}</Notice>}
      <Panel title={`Study questions (${rows.length})`} actions={<LinkButton href="/admin/study/new" tone="primary">+ New question</LinkButton>}>
        <form className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto_auto_auto]">
          <input name="q" defaultValue={sp.q} placeholder="Search question or answer…" className={inputClass} />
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
          <select name="level" defaultValue={sp.level ?? ""} className={inputClass}>
            <option value="">SL + HL</option>
            <option value="SL">SL</option>
            <option value="HL">HL</option>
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
                <th className={thClass}>Question</th>
                <th className={thClass}>Answer</th>
                <th className={thClass}>Subtopic</th>
                <th className={thClass}>Level</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-shallow/50">
                  <td className={tdClass}>
                    <Link href={`/admin/study/${r.id}`} className="text-foam hover:text-lumen">
                      {r.question}
                    </Link>
                  </td>
                  <td className={`${tdClass} text-tier-schooler`}>{r.answer_canonical}</td>
                  <td className={`${tdClass} whitespace-nowrap text-drift`}>{r.subtopic}</td>
                  <td className={tdClass}>{r.level}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    {!r.active && <Badge tone="off">Inactive</Badge>}{" "}
                    <form action={markReviewed.bind(null, r.id, !r.reviewed)} className="inline">
                      <Button className="!px-1.5 !py-0.5 text-[11px]" tone={r.reviewed ? "quiet" : "primary"}>
                        {r.reviewed ? "✓ Reviewed" : "Mark reviewed"}
                      </Button>
                    </form>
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
