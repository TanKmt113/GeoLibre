import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

async function waitForMap(page: Page): Promise<void> {
  await expect(page.getByTestId("map-canvas")).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible({
    timeout: 30_000,
  });
}

async function createProject(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await page.getByTestId("project-new-btn").click();
  await page.getByTestId("project-name-input").fill(name);
  await page.getByTestId("project-create-submit").click();
  await expect(page).toHaveURL(/\/workspace\/.+/);
  await waitForMap(page);
}

test("imports shapefile zip", async ({ page }) => {
  await createProject(page, "e2e-shapefile");
  await page.getByTestId("import-file-input").setInputFiles(
    path.resolve(process.cwd(), "sample-data/survey/shapefile/parcels.zip"),
  );
  await expect(page.getByTestId("import-preview-dialog")).toBeVisible({
    timeout: 20_000,
  });
  await page.getByTestId("import-confirm-btn").click();
  await expect(page.locator('[data-testid="layer-row"]').first()).toBeVisible({
    timeout: 30_000,
  });
});
