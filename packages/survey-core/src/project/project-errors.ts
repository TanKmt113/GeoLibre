export class StorageQuotaError extends Error {
  constructor(message = "Local storage quota exceeded") {
    super(message);
    this.name = "StorageQuotaError";
  }
}

export class ProjectSchemaError extends Error {
  constructor(
    public readonly expected: string,
    public readonly actual: string,
  ) {
    super(`Project schema mismatch: expected ${expected}, got ${actual}`);
    this.name = "ProjectSchemaError";
  }
}
