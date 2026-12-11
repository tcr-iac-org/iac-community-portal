import { expect, test } from "@playwright/test";

test("map search finds a town and links to its portal", async ({ page }) => {
  await page.goto("/map");
  await page.getByLabel("City name or ZIP code").fill("Nisswa, MN");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.locator(".leaflet-popup")).toContainText("Nisswa, MN");
  await expect(page.locator(".leaflet-popup")).toContainText("Active IAC");
  await expect(page.getByRole("link", { name: "Access Community Page →" })).toHaveAttribute(
    "href",
    "/service-centers/9?zip=56468",
  );
});

test("map search offers a picker for same-name towns", async ({ page }) => {
  await page.goto("/map");
  await page.getByLabel("City name or ZIP code").fill("Washington");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Choose a town" })).toBeVisible();
});

test("view=map opens straight onto the map with Service Centers", async ({ page }) => {
  await page.goto("/map?view=map");
  await expect(page.locator(".leaflet-interactive").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "IAC Profile Page" })).toBeVisible();
});

// The community map draws ZIP boundaries from the live Census TIGERweb API.
test("community map loads boundaries and switches indicators", async ({ page }) => {
  await page.goto("/service-centers/9/map?zip=56401&view=neighborhood");
  await expect(page.getByText("Brainerd Service Center · Neighborhood Map")).toBeVisible();
  await expect(page.locator(".leaflet-tooltip").filter({ hasText: "Nisswa" })).toBeVisible({
    timeout: 30_000,
  });
  await page.getByLabel("View Indicator").selectOption("pop_change");
  await expect(page.getByText("Brainerd — Population Change View")).toBeVisible();
  await expect(page.getByText("Significant growth")).toBeVisible();
});
