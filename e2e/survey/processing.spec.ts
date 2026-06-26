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

async function importFile(page: Page, filePath: string): Promise<void> {
  await page.getByTestId("import-file-input").setInputFiles(filePath);
  await expect(page.getByTestId("import-preview-dialog")).toBeVisible();
  await page.getByTestId("import-confirm-btn").click();
  await expect(page.locator('[data-testid="layer-row"]').first()).toBeVisible({
    timeout: 20_000,
  });
}

async function enableDeveloperMode(page: Page): Promise<void> {
  await page.getByRole("button", { name: /settings/i }).click();
  await page.getByTestId("settings-developer-mode").check();
  await page.getByRole("button", { name: /close/i }).click();
}

test("attribute table filter and export toolbar", async ({ page }) => {
  await createProject(page, "e2e-processing-attr");
  await importFile(
    page,
    path.resolve(process.cwd(), "sample-data/survey/stations.csv"),
  );

  const layerRow = page.locator('[data-testid="layer-row"]').first();
  await layerRow.hover();
  await page.getByLabel(/attribute table/i).click();
  await expect(page.getByTestId("attribute-table")).toBeVisible();
  await page.getByTestId("attribute-filter-add").click();
  await expect(page.getByTestId("attribute-export-filtered")).toBeVisible();
});

test("export wizard opens", async ({ page }) => {
  await createProject(page, "e2e-processing-export");
  await importFile(
    page,
    path.resolve(process.cwd(), "sample-data/survey/points.geojson"),
  );
  await page.getByTestId("toolbar-export").click();
  await expect(page.getByTestId("export-wizard-dialog")).toBeVisible();
});

test("validation report panel", async ({ page }) => {
  await createProject(page, "e2e-processing-validate");
  await importFile(
    page,
    path.resolve(process.cwd(), "sample-data/survey/validation/defects.geojson"),
  );
  await page.getByTestId("toolbar-validation").click();
  await expect(page.getByTestId("validation-dialog")).toBeVisible();
  await page.getByTestId("validation-run").click();
  await expect(page.getByTestId("validation-report")).toBeVisible({
    timeout: 20_000,
  });
});

test("batch transform dialog", async ({ page }) => {
  await createProject(page, "e2e-processing-transform");
  await importFile(
    page,
    path.resolve(process.cwd(), "sample-data/survey/vn2000/wgs84-points.geojson"),
  );
  await page.getByTestId("toolbar-batch-transform").click();
  await expect(page.getByTestId("batch-transform-dialog")).toBeVisible();
});

test("developer tools panel", async ({ page }) => {
  await createProject(page, "e2e-processing-devtools");
  await enableDeveloperMode(page);
  await expect(page.getByTestId("devtools-panel")).toBeVisible();
  await page.getByTestId("devtools-tab-duckdb").click();
  await expect(page.getByTestId("duckdb-console")).toBeVisible();
});
