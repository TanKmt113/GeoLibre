import { expect, test, type Page } from "@playwright/test";

async function waitForMap(page: Page): Promise<void> {
  await expect(page.getByTestId("map-canvas")).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible({
    timeout: 30_000,
  });
}

async function createProject(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await expect(page.getByTestId("project-gallery")).toBeVisible();
  await page.getByTestId("project-new-btn").click();
  await page.getByTestId("project-name-input").fill(name);
  await page.getByTestId("project-create-submit").click();
  await expect(page).toHaveURL(/\/workspace\/.+/);
  await waitForMap(page);
}

test("creates a project and adds a vector layer", async ({ page }) => {
  await createProject(page, "e2e-foundation");

  await expect(page.getByTestId("layer-panel")).toBeVisible();
  await page.getByTestId("layer-add-vector").click();

  await expect(
    page.locator('[data-testid="layer-row"][data-layer-name="vector-1"]'),
  ).toBeVisible();
});
