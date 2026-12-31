import { expect, test } from "@playwright/test";
import { db, join } from "./helpers";

test("join → daily dive → results", async ({ page }) => {
  await join(page, "/daily");
  await expect(page).toHaveURL(/\/daily$/);
  await page.getByRole("button", { name: /begin descent/i }).click();

  const client = db();
  const used = new Set<string>();
  for (let round = 1; round <= 7; round++) {
    await expect(page.getByText(new RegExp(`Prompt ${round} of 7`))).toBeVisible();
    const text = (await page.locator("h1").first().innerText()).trim();
    const { data: prompt } = await client.from("prompts").select("id").eq("text", text).single();
    const { data: answers } = await client.from("prompt_answers").select("canonical").eq("prompt_id", prompt!.id);
    const input = page.getByLabel("Your answer");
    const next = page.getByRole("button", { name: /descend|surface for results/i });

    for (const a of answers!.map((x) => x.canonical as string).filter((c) => !used.has(c))) {
      await input.fill(a);
      await input.press("Enter");
      if (await next.isVisible({ timeout: 5_000 }).catch(() => false)) {
        used.add(a);
        break;
      }
    }
    await expect(next).toBeVisible();
    await next.click();
  }

  await expect(page).toHaveURL(/\/daily\/results/, { timeout: 45_000 });
  await expect(page.getByText("The haul")).toBeVisible();
  await expect(page.getByLabel("Tier per prompt")).toBeVisible();

  await page.goto("/daily");
  await expect(page).toHaveURL(/\/daily\/results/);
});
