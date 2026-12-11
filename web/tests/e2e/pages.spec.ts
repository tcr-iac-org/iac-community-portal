import { expect, test } from "@playwright/test";

/** Smoke tests: every page renders its key content without console errors. */
const pages: [path: string, title: string | RegExp, text: string][] = [
  ["/", "The Information Age Community", "Community Concepts"],
  ["/intro", "Introduction — IAC", "INFORMATION AGE COMMUNITY"],
  ["/find", /Find Your Community Portal/, "Find your community portal"],
  ["/lens", /Go to Your Lens/, "Go straight to your Lens page"],
  ["/receptionists", /Community Receptionists/, "Coming Soon"],
  [
    "/service-centers/9?zip=56401",
    /Brainerd Service Center/,
    "A Great Community in the Great Outdoors",
  ],
  ["/service-centers/9/profile?zip=56401", /Brainerd Service Center/, "IAC Viability Index"],
  ["/service-centers", /Full Community Report/, "Land Cover — Aggregated Across All Communities"],
  ["/service-centers/9/viability?zip=56401", /Viability Calculator/, "for the Brainerd Community"],
  ["/communities/56468?scid=9", /Nisswa, MN/, "Welcome to The Town of Nisswa"],
  ["/docs/econsensus-report", /e-Consensus Forum/, "e-Consensus Forum"],
  ["/styleguide", /Style Guide/, "Rules (enforced in CI)"],
];

for (const [path, title, text] of pages) {
  test(`${path} renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.getByText(text, { exact: false }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("unknown document shows not found", async ({ page }) => {
  await page.goto("/docs/no-such-doc");
  await expect(page.getByText("Page not found")).toBeVisible();
});

test("portal menu opens a directory listing", async ({ page }) => {
  await page.goto("/service-centers/9?zip=56401");
  for (const name of [
    "Retail Trade",
    "Building Material and Garden Equipment and Supplies Dealers",
    "Building Material and Supplies Dealers",
    "Hardware Retailers",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  const dialog = page.getByRole("dialog", { name: "Hardware Retailers" });
  await expect(dialog.locator("tbody tr")).toHaveCount(25);
  await dialog.getByLabel("Filter by ZIP:").fill("56401");
  await expect(dialog.locator("tbody tr").first()).toContainText("56401");
});

test("lens search redirects to the portal", async ({ page }) => {
  await page.goto("/lens");
  await page.getByLabel("ZIP code or City, State").fill("Brainerd, MN");
  await page.getByRole("button", { name: "Go" }).click();
  await expect(page).toHaveURL(/\/service-centers\/9\?zip=56401$/);
});

test("lens search explains a miss", async ({ page }) => {
  await page.goto("/lens/go?q=atlantis");
  await expect(page.getByRole("status")).toContainText("Could not find that community");
});
