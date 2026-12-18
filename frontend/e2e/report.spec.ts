import { expect, test } from "@playwright/test";

test("authenticated citizen can preview AI triage on report page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Citizen/i }).click();
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.goto("/report");
  await page.getByPlaceholder(/Deep pothole/i).fill("Broken streetlight near West Gate");
  await page.getByPlaceholder(/Describe the hazard/i).fill("Streetlight is completely dark at night.");
  await page.getByRole("button", { name: /Preview AI Analysis/i }).click();
  await expect(page.getByText(/Predicted Category/i)).toBeVisible();
});
