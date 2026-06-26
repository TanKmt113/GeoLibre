import { expect, test, type Page } from "@playwright/test";

async function openWorkspace(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByTestId("project-new-btn").click();
  await page.getByTestId("project-name-input").fill("e2e-plugin");
  await page.getByTestId("project-create-submit").click();
  await expect(page).toHaveURL(/\/workspace\/.+/);
  await expect(page.getByTestId("map-canvas")).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible({
    timeout: 30_000,
  });
}

test("reference plugin registers a toolbar button", async ({ page }) => {
  await openWorkspace(page);

  const helloBtn = page.getByTestId("plugin-toolbar-hello-btn");
  await expect(helloBtn).toBeVisible();
  await expect(helloBtn).toHaveText("Hello");
  await helloBtn.click();
  // Button is wired through PluginRegistry without core edits (SC-006).
});
