import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { dbUrl, safeError } from "./env";

const url = dbUrl();
const sql = postgres(url, { max: 1, ssl: "require", prepare: false, onnotice: () => {} });
const dir = join(process.cwd(), "supabase", "migrations");

async function main() {
  await sql`create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())`;
  await sql`alter table public._migrations enable row level security`;
  const done = new Set((await sql<{ name: string }[]>`select name from public._migrations`).map((r) => r.name));

  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const body = readFileSync(join(dir, file), "utf8");
    process.stdout.write(`Applying ${file} … `);
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`insert into public._migrations (name) values (${file})`;
    });
    console.log("done");
    applied++;
  }
  console.log(applied ? `${applied} migration(s) applied.` : "Database is up to date.");
}

main()
  .catch((e) => {
    console.error("\nMigration failed:", safeError(e));
    process.exitCode = 1;
  })
  .finally(() => sql.end());
