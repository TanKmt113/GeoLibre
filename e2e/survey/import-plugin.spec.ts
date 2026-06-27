import { expect, test } from "@playwright/test";

test("hello-import plugin toolbar button is visible", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("project-new-btn").click();
  await page.getByTestId("project-name-input").fill("e2e-plugin-import");
  await page.getByTestId("project-create-submit").click();
  await page.getByTestId("toolbar-menu-plugins").click();
  await expect(page.getByTestId("plugin-toolbar-hello-import-btn")).toBeVisible();
});
