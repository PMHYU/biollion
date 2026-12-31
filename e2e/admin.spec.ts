import { expect, test } from "@playwright/test";
import { db, E2E_ALIAS, join } from "./helpers";

test("admin adds an alias, then re-scores", async ({ page }) => {
  const name = await join(page);
  const client = db();

  const denied = await page.goto("/admin");
  expect(denied?.status()).toBe(404);

  await client.from("profiles").update({ is_admin: true }).eq("nickname", name);
  const { data: prompt } = await client.from("prompts").select("id").eq("active", true).order("content_id").limit(1).single();
  await page.goto(`/admin/prompts/${prompt!.id}`);

  const aliases = page.locator('textarea[name="aliases"]').first();
  const current = await aliases.inputValue();
  await aliases.fill(current ? `${current}, ${E2E_ALIAS}` : E2E_ALIAS);
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await expect(page.getByRole("status")).toBeVisible();

  const { data: saved } = await client.from("prompt_answers").select("id").eq("prompt_id", prompt!.id).contains("aliases", [E2E_ALIAS]);
  expect(saved?.length).toBe(1);

  await page.getByRole("button", { name: "Re-score" }).click();
  await expect(page.getByRole("status")).toContainText(/re-?scor/i);
});
