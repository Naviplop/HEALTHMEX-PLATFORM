import { test, expect } from "@playwright/test";

test("public home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Healthmex Platform");
});

test("public home page shows system status section", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Estado del Sistema")).toBeVisible();
});
