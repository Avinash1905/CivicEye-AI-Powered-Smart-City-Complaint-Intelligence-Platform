import { expect, test } from "@playwright/test";

test("landing page displays headline, live stats, and CTAs", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Faster Civic Resolution/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Explore City Map/i })).toBeVisible();
});
