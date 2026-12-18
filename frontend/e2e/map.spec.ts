import { expect, test } from "@playwright/test";

test("city map page renders filters and legend", async ({ page }) => {
  await page.goto("/map");
  await expect(page.getByText(/Smart City Intelligence Map/i)).toBeVisible();
  await expect(page.getByText(/Severity Legend/i)).toBeVisible();
});
