import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const file = join(process.cwd(), ".env.local");
if (existsSync(file)) {
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    const value = m[2].replace(/^["']|["']$/g, "");
    if (!(m[1] in process.env)) process.env[m[1]] = value;
  }
}

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. Fill it in .env.local (see .env.example).`);
    process.exit(1);
  }
  return v;
}

export function dbUrl(): string {
  const raw = requireEnv("SUPABASE_DB_URL").trim();
  const m = raw.match(/^(postgres(?:ql)?:\/\/)([^:]+):(.*)@([^@]+)$/);
  if (!m) {
    console.error("SUPABASE_DB_URL doesn't look like postgresql://user:password@host:port/db");
    process.exit(1);
  }
  const [, scheme, user, password, rest] = m;
  let decoded = password;
  try {
    decoded = decodeURIComponent(password);
  } catch {
  }
  return `${scheme}${user}:${encodeURIComponent(decoded)}@${rest}`;
}

export function safeError(e: unknown): string {
  const err = e as { code?: string; message?: string };
  if (err?.code === "ENOTFOUND") return "Couldn't reach the database host. Check SUPABASE_DB_URL.";
  if (err?.code === "28P01") return "Wrong database password in SUPABASE_DB_URL.";
  if (err?.code === "ECONNREFUSED" || err?.code === "ETIMEDOUT") return "Database connection refused or timed out.";
  const msg = String(err?.message ?? e);
  return msg.replace(/postgres(ql)?:\/\/\S+/g, "<db-url>").slice(0, 300) + (err?.code ? ` (code ${err.code})` : "");
}
