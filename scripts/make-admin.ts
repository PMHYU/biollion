import postgres from "postgres";
import { dbUrl, safeError } from "./env";

const nickname = process.argv.slice(2).find((a) => !a.startsWith("--"));
const remove = process.argv.includes("--remove");
if (!nickname) {
  console.error("Usage: npm run make-admin -- <nickname> [--remove]");
  process.exit(1);
}

const sql = postgres(dbUrl(), { max: 1, ssl: "require", prepare: false, onnotice: () => {} });

async function main() {
  const rows = await sql<{ nickname: string; is_admin: boolean }[]>`
    update public.profiles set is_admin = ${!remove}
    where lower(nickname) = lower(${nickname!})
    returning nickname, is_admin`;
  if (!rows.length) {
    console.error(`No player called "${nickname}". Join the app with that nickname first.`);
    process.exitCode = 1;
    return;
  }
  console.log(`${rows[0].nickname} is ${rows[0].is_admin ? "now an admin. Open /admin." : "no longer an admin."}`);
}

main()
  .catch((e) => {
    console.error("Failed:", safeError(e));
    process.exitCode = 1;
  })
  .finally(() => sql.end());
