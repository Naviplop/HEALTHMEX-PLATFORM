import { test, expect } from "@playwright/test";

test("admin dashboard loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Panel Administrativo");
});

test("admin dashboard shows system status section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Estado del Sistema")).toBeVisible();
});
