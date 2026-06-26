import type { ImporterRegistration } from "@survey/core";

export class ImporterRegistry {
  private importers = new Map<string, ImporterRegistration>();

  register(importer: ImporterRegistration): () => void {
    this.importers.set(importer.id, importer);
    return () => this.importers.delete(importer.id);
  }

  list(): ImporterRegistration[] {
    return [...this.importers.values()].sort(
      (a, b) => (b.priority ?? 0) - (a.priority ?? 0),
    );
  }

  get(id: string): ImporterRegistration | undefined {
    return this.importers.get(id);
  }
}
