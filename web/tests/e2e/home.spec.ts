import { expect, test } from "@playwright/test";

test("home page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("The Information Age Community");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Information Age Community");
});
