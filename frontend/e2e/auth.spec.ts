import { expect, test } from "@playwright/test";

test("demo citizen can sign in from login page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Citizen/i }).click();
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});
