import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import "../scripts/env";

export const E2E_PREFIX = "e2etest";
export const E2E_ALIAS = "e2ealiasxyz";

export function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

export function nickname() {
  return `${E2E_PREFIX}${Math.random().toString(36).slice(2, 8)}`;
}

export async function join(page: Page, next = "/"): Promise<string> {
  const name = nickname();
  await page.goto(`/join?next=${encodeURIComponent(next)}`);
  await page.locator('input[name="nickname"]').fill(name);
  await page.locator('input[name="code"]').fill(process.env.CLASS_JOIN_CODE!);
  await page.getByRole("button", { name: /join/i }).click();
  await expect(page).not.toHaveURL(/\/join/, { timeout: 45_000 });
  return name;
}

export async function cleanUp() {
  const client = db();
  const { data } = await client.from("profiles").select("id").like("nickname", `${E2E_PREFIX}%`);
  for (const p of data ?? []) await client.auth.admin.deleteUser(p.id);
  const { data: answers } = await client.from("prompt_answers").select("id, aliases").contains("aliases", [E2E_ALIAS]);
  for (const a of answers ?? []) {
    await client
      .from("prompt_answers")
      .update({ aliases: (a.aliases as string[]).filter((x) => x !== E2E_ALIAS) })
      .eq("id", a.id);
  }
}
