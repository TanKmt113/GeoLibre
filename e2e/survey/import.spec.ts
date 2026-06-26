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
  await expect(page.getByTestId("project-gallery")).toBeVisible();
  await page.getByTestId("project-new-btn").click();
  await page.getByTestId("project-name-input").fill(name);
  await page.getByTestId("project-create-submit").click();
  await expect(page).toHaveURL(/\/workspace\/.+/);
  await waitForMap(page);
}

async function importFileAndConfirm(page: Page, filePath: string): Promise<void> {
  await page.getByTestId("import-file-input").setInputFiles(filePath);
  await expect(page.getByTestId("import-preview-dialog")).toBeVisible();
  await expect(page.getByTestId("import-preview-map")).toBeVisible({
    timeout: 15_000,
  });
  await page.getByTestId("import-confirm-btn").click();
  await expect(page.locator('[data-testid="layer-row"]').first()).toBeVisible({
    timeout: 15_000,
  });
}

test("imports GeoJSON via file picker", async ({ page }) => {
  await createProject(page, "e2e-import-geojson");
  await importFileAndConfirm(
    page,
    path.resolve(process.cwd(), "sample-data/survey/points.geojson"),
  );
});

test("imports CSV via file picker", async ({ page }) => {
  await createProject(page, "e2e-import-csv");
  await importFileAndConfirm(
    page,
    path.resolve(process.cwd(), "sample-data/survey/stations.csv"),
  );
});

test("imports KML via file picker", async ({ page }) => {
  await createProject(page, "e2e-import-kml");
  await importFileAndConfirm(
    page,
    path.resolve(process.cwd(), "sample-data/survey/boundary.kml"),
  );
});

test("imports Excel via file picker", async ({ page }) => {
  await createProject(page, "e2e-import-excel");
  await importFileAndConfirm(
    page,
    path.resolve(process.cwd(), "sample-data/survey/coordinates.xlsx"),
  );
});
