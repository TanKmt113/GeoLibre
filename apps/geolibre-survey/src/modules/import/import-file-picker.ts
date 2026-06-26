/** Returns false when the hidden file input is not mounted yet. */
let fileInput: HTMLInputElement | null = null;

export function registerImportFileInput(el: HTMLInputElement | null): void {
  fileInput = el;
}

export function openImportFilePicker(): boolean {
  if (!fileInput) return false;
  fileInput.click();
  return true;
}
