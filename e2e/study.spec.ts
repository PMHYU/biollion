import { expect, test } from "@playwright/test";
import { db, join } from "./helpers";

test("study session: right answer, then wrong answer with explanation", async ({ page }) => {
  await join(page, "/study");
  await page.getByRole("button", { name: /start diving/i }).click();
  await expect(page).toHaveURL(/\/study\/play/);

  const client = db();
  const question = page.locator("h1").first();
  const input = page.getByLabel("Your answer");

  await expect(input).toBeEnabled();
  const q1 = (await question.innerText()).trim();
  const { data } = await client.from("study_questions").select("answer_canonical").eq("question", q1).limit(1).single();
  await input.fill(data!.answer_canonical as string);
  await input.press("Enter");
  await expect(page.getByText("✓ Correct")).toBeVisible();

  await page.getByRole("button", { name: /next/i }).click();
  await expect(question).not.toHaveText(q1);
  await expect(input).toBeEnabled();
  await input.fill("definitely not the answer");
  await input.press("Enter");
  await expect(page.getByText("✗ Not quite")).toBeVisible();
  await expect(page.getByText(/^Answer:/)).toBeVisible();
});
