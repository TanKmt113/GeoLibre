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

test("imports DXF and opens COGO workspace", async ({ page }) => {
  await createProject(page, "e2e-cad-cogo");

  const dxfPath = path.resolve(
    process.cwd(),
    "sample-data/survey/cad/mixed-entities-r2000.dxf",
  );
  await page.getByTestId("dxf-file-input").setInputFiles(dxfPath);
  await expect(page.getByText(/Import DXF|Nhập DXF/i)).toBeVisible();
  await page.getByRole("button", { name: /Import|Nhập/i }).click();
  await expect(page.getByTestId("layer-panel")).toBeVisible({ timeout: 30_000 });

  await page.getByTestId("toolbar-menu-survey").click();
  await page.getByTestId("toolbar-cogo").click();
  await expect(page.getByTestId("cogo-op")).toBeVisible();
  await page.getByTestId("cogo-run").click();
  await expect(page.getByText(/closure|đóng|error|lỗi/i)).toBeVisible({
    timeout: 15_000,
  });
});

test("DWG import rejects invalid file with error toast", async ({ page }) => {
  await createProject(page, "e2e-dwg-invalid");

  const { writeFileSync, mkdirSync } = await import("node:fs");
  const tmpDir = test.info().outputDir;
  mkdirSync(tmpDir, { recursive: true });
  const tmpDwg = path.join(tmpDir, "stub.dwg");
  writeFileSync(tmpDwg, Buffer.from("AC1024-stub"));

  await page.getByTestId("dwg-file-input").setInputFiles(tmpDwg);
  await expect(
    page.getByText(/failed|thất bại|convert|DXF/i),
  ).toBeVisible({ timeout: 15_000 });
});
