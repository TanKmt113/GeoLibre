import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import {
  DEFAULT_MAP_VIEW,
  ProjectRepository,
  serializeProject,
} from "@survey/core";

describe("ProjectRepository", () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    globalThis.localStorage = {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  });

  afterEach(() => storage.clear());

  it("saves and loads projects", () => {
    const repo = new ProjectRepository();
    const record = serializeProject({
      id: "p1",
      name: "Test",
      description: "",
      layers: [],
      mapView: DEFAULT_MAP_VIEW,
    });
    repo.save(record);
    const loaded = repo.load("p1");
    assert.equal(loaded?.name, "Test");
    assert.equal(repo.list().length, 1);
  });
});
