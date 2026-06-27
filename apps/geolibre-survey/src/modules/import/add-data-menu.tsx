/** Add-data menu actions for Phase 5 raster (COG) and LiDAR imports. */
export function openCogFilePicker(): HTMLInputElement | null {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".tif,.tiff,.cog";
  input.style.display = "none";
  document.body.appendChild(input);
  return input;
}

export function pickCogFile(onFile: (file: File) => void): void {
  const input = openCogFilePicker();
  if (!input) return;
  input.addEventListener(
    "change",
    () => {
      const file = input.files?.[0];
      if (file) onFile(file);
      input.remove();
    },
    { once: true },
  );
  input.click();
}

export function openLidarFilePicker(): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".las,.laz,.copc.laz";
  input.style.display = "none";
  document.body.appendChild(input);
  return input;
}

export function pickLidarFile(onFile: (file: File) => void): void {
  const input = openLidarFilePicker();
  input.addEventListener(
    "change",
    () => {
      const file = input.files?.[0];
      if (file) onFile(file);
      input.remove();
    },
    { once: true },
  );
  input.click();
}

export function openPhotogrammetryFilePicker(): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".geojson,.json,.csv";
  input.style.display = "none";
  document.body.appendChild(input);
  return input;
}

export function pickPhotogrammetryFile(onFile: (file: File) => void): void {
  const input = openPhotogrammetryFilePicker();
  input.addEventListener(
    "change",
    () => {
      const file = input.files?.[0];
      if (file) onFile(file);
      input.remove();
    },
    { once: true },
  );
  input.click();
}
