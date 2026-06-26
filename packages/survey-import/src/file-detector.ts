import type { ImporterRegistration } from "@survey/core";
import type { ImporterRegistry } from "./importer-registry.js";

export class FileDetector {
  detect(file: File, registry: ImporterRegistry): ImporterRegistration | null {
    const name = file.name.toLowerCase();
    const ext = name.includes(".") ? `.${name.split(".").pop()}` : "";
    const mime = file.type;

    const candidates = registry.list().filter((i) => i.supported);
    const byExt = candidates.filter((i) =>
      i.extensions.some((e) => e.toLowerCase() === ext),
    );
    if (byExt.length) return byExt[0]!;

    if (mime) {
      const byMime = candidates.filter((i) =>
        i.mimeTypes?.some((m) => m === mime),
      );
      if (byMime.length) return byMime[0]!;
    }

    return null;
  }
}
