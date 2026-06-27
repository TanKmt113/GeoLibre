import { DwgAdapterRegistry } from "./adapter-registry.js";
import { libredwgDwgAdapter } from "./libredwg-adapter.js";
import { stubDwgAdapter } from "./stub-adapter.js";
import { testDwgAdapter } from "./test-adapter.js";

/** Ship adapters: LibreDWG (default) + stub + in-memory test fixture. */
export function createDefaultDwgRegistry(): DwgAdapterRegistry {
  const registry = new DwgAdapterRegistry();
  registry.register(libredwgDwgAdapter, { default: true });
  registry.register(stubDwgAdapter);
  registry.register(testDwgAdapter);
  return registry;
}
