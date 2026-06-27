import {
  createCogBitmapDeckPlugin,
  createGeoJsonDeckPlugin,
  createPointCloudDeckPlugin,
  createTerrainDeckPlugin,
  createTile3DStubDeckPlugin,
  registerDeckLayerPlugin,
} from "@survey/plugins";
import { useEffect, useRef } from "react";

let registered = false;

/** Register built-in deck.gl layer plugins once per app session. */
export function useDeckPlugins(): void {
  const done = useRef(false);

  useEffect(() => {
    if (done.current || registered) return;
    done.current = true;
    registered = true;

    registerDeckLayerPlugin(
      createCogBitmapDeckPlugin(() => null),
    );
    registerDeckLayerPlugin(createGeoJsonDeckPlugin(() => null));
    registerDeckLayerPlugin(createPointCloudDeckPlugin(() => null));
    registerDeckLayerPlugin(createTerrainDeckPlugin());
    registerDeckLayerPlugin(createTile3DStubDeckPlugin());
  }, []);
}
