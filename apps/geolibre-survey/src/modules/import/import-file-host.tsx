import { useImport } from "@/modules/import/use-import";
import { registerImportFileInput } from "@/modules/import/import-file-picker";

const IMPORT_ACCEPT =
  ".geojson,.json,.csv,.xlsx,.kml,.gpx,.topojson,.shp,.zip,application/geo+json,application/json,text/csv,application/zip";

/** Hidden file input mounted at layout level so toolbar Import always works. */
export function ImportFileHost() {
  const { onFiles } = useImport();

  const setInputRef = (el: HTMLInputElement | null) => {
    registerImportFileInput(el);
  };

  return (
    <input
      ref={setInputRef}
      type="file"
      multiple
      accept={IMPORT_ACCEPT}
      className="sr-only"
      data-testid="import-file-input"
      onChange={(e) => {
        if (e.target.files?.length) void onFiles(e.target.files);
        e.target.value = "";
      }}
    />
  );
}
