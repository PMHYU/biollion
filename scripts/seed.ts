import postgres from "postgres";
import { loadContent } from "../content/load";
import { answerSlug } from "../content/schema";
import { CREATURES } from "../lib/creatures";
import { dbUrl, safeError } from "./env";

const url = dbUrl();
const sql = postgres(url, { max: 1, ssl: "require", prepare: false, onnotice: () => {} });

async function seedCreatures() {
  for (const c of CREATURES) {
    await sql`
      insert into public.creatures (id, name, unlock_streak, fact, svg_key)
      values (${c.id}, ${c.name}, ${c.unlockStreak}, ${c.fact}, ${c.id})
      on conflict (id) do update set name = excluded.name, unlock_streak = excluded.unlock_streak,
        fact = excluded.fact, svg_key = excluded.svg_key`;
  }
  console.log(`  Creatures: ${CREATURES.length} up to date`);
}

async function main() {
  await seedCreatures();
  if (process.argv.includes("--creatures-only")) return;

  const { promptFiles, studyFiles, problems } = loadContent();
  if (problems.length) {
    console.error(`Content has ${problems.length} schema problem(s). Run npm run validate:content first.`);
    process.exit(1);
  }

  const stats = { promptsNew: 0, promptsUpdated: 0, promptsSkipped: 0, studyNew: 0, studyUpdated: 0, studySkipped: 0 };

  await sql.begin(async (tx) => {
    for (const { data } of promptFiles) {
      for (const p of data.prompts) {
        const [existing] = await tx<{ id: string; reviewed: boolean }[]>`
          select id, reviewed from public.prompts where content_id = ${p.id}`;
        if (existing?.reviewed) {
          stats.promptsSkipped++;
          continue;
        }
        let promptId: string;
        if (existing) {
          promptId = existing.id;
          await tx`update public.prompts set text = ${p.text}, theme = ${data.theme}, subtopic = ${p.subtopic},
                   level = ${p.level} where id = ${promptId}`;
          stats.promptsUpdated++;
        } else {
          const [row] = await tx<{ id: string }[]>`
            insert into public.prompts (content_id, text, theme, subtopic, level, reviewed)
            values (${p.id}, ${p.text}, ${data.theme}, ${p.subtopic}, ${p.level}, ${p.reviewed})
            returning id`;
          promptId = row.id;
          stats.promptsNew++;
        }

        const slugs: string[] = [];
        for (const a of p.answers) {
          const slug = answerSlug(a.canonical);
          slugs.push(slug);
          await tx`
            insert into public.prompt_answers
              (prompt_id, slug, canonical, aliases, exact_aliases, exact_only, prior_popularity, note)
            values (${promptId}, ${slug}, ${a.canonical}, ${a.aliases}, ${a.exactAliases}, ${a.exactOnly},
                    ${a.prior}, ${a.note ?? null})
            on conflict (prompt_id, slug) do update set
              canonical = excluded.canonical, aliases = excluded.aliases,
              exact_aliases = excluded.exact_aliases, exact_only = excluded.exact_only,
              prior_popularity = excluded.prior_popularity, note = excluded.note`;
        }
        await tx`delete from public.prompt_answers where prompt_id = ${promptId} and slug <> all(${slugs})`;
        await tx`delete from public.prompt_near_misses where prompt_id = ${promptId}`;
        for (const nm of new Set(p.nearMisses)) {
          await tx`insert into public.prompt_near_misses (prompt_id, text) values (${promptId}, ${nm})`;
        }
      }
    }

    for (const { data } of studyFiles) {
      for (const q of data.questions) {
        const rows = await tx<{ inserted: boolean }[]>`
          insert into public.study_questions
            (content_id, question, theme, subtopic, level, answer_canonical, aliases, exact_aliases,
             exact_only, near_misses, explanation, reviewed)
          values (${q.id}, ${q.question}, ${data.theme}, ${q.subtopic}, ${q.level}, ${q.answer}, ${q.aliases},
                  ${q.exactAliases}, ${q.exactOnly}, ${q.nearMisses}, ${q.explanation}, ${q.reviewed})
          on conflict (content_id) do update set
            question = excluded.question, theme = excluded.theme, subtopic = excluded.subtopic,
            level = excluded.level, answer_canonical = excluded.answer_canonical, aliases = excluded.aliases,
            exact_aliases = excluded.exact_aliases, exact_only = excluded.exact_only,
            near_misses = excluded.near_misses, explanation = excluded.explanation
          where public.study_questions.reviewed = false
          returning (xmax = 0) as inserted`;
        if (!rows.length) stats.studySkipped++;
        else if (rows[0].inserted) stats.studyNew++;
        else stats.studyUpdated++;
      }
    }
  });

  console.log("Seed complete.");
  console.log(`  Prompts: ${stats.promptsNew} new, ${stats.promptsUpdated} updated, ${stats.promptsSkipped} kept (reviewed)`);
  console.log(`  Study questions: ${stats.studyNew} new, ${stats.studyUpdated} updated, ${stats.studySkipped} kept (reviewed)`);
}

main()
  .catch((e) => {
    console.error("Seed failed:", safeError(e));
    process.exitCode = 1;
  })
  .finally(() => sql.end());
