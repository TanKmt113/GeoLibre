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

test("switches to 3D and imports COG plus LiDAR fixtures", async ({ page }) => {
  await createProject(page, "e2e-3d-phase5");

  await page.getByTestId("scene-mode-3d").click();
  await expect(page.getByTestId("scene-toolbar")).toBeVisible();

  const cogPath = path.resolve(
    process.cwd(),
    "sample-data/survey/raster/sample-cog.tif",
  );
  await page.getByTestId("toolbar-menu-data").click();
  await page.getByTestId("add-data-cog").click();
  await expect(page.getByTestId("cog-import-dialog")).toBeVisible();
  await page
    .getByTestId("cog-import-dialog")
    .locator('input[type="file"]')
    .setInputFiles(cogPath);
  await expect(page.getByText(/Opened sample-cog|Đã mở sample-cog/i)).toBeVisible({
    timeout: 30_000,
  });

  const lasPath = path.resolve(
    process.cwd(),
    "sample-data/survey/lidar/synthetic-points.las",
  );
  await page.getByTestId("toolbar-menu-data").click();
  await page.getByTestId("add-data-lidar").click();
  await expect(page.getByTestId("lidar-import-dialog")).toBeVisible();
  await page
    .getByTestId("lidar-import-dialog")
    .locator('input[type="file"]')
    .setInputFiles(lasPath);
  await expect(
    page.getByText(/Opened synthetic-points|Đã mở synthetic-points/i),
  ).toBeVisible({ timeout: 30_000 });
});
