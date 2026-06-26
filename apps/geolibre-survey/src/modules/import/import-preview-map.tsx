import type { BBox, GeoFeature } from "@survey/core";
import { getBasemapStyleUrl } from "@survey/map";
import maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";

interface ImportPreviewMapProps {
  features?: GeoFeature[];
  bounds?: BBox;
}

function toFeatureCollection(features: GeoFeature[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: features.map((f) => ({
      type: "Feature",
      id: f.id,
      properties: f.properties as GeoJSON.GeoJsonProperties,
      geometry: f.geometry as GeoJSON.Geometry,
    })),
  };
}

/** Static mini-map for import preview — non-interactive. */
export function ImportPreviewMap({ features, bounds }: ImportPreviewMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !features?.length || !bounds) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getBasemapStyleUrl("openfreemap"),
      interactive: false,
      attributionControl: false,
      center: [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2],
      zoom: 10,
    });

    const data = toFeatureCollection(features);

    map.on("load", () => {
      map.addSource("import-preview", { type: "geojson", data });
      map.addLayer({
        id: "import-preview-fill",
        type: "fill",
        source: "import-preview",
        filter: ["==", ["geometry-type"], "Polygon"],
        paint: { "fill-color": "#1d6fd4", "fill-opacity": 0.2 },
      });
      map.addLayer({
        id: "import-preview-line",
        type: "line",
        source: "import-preview",
        filter: ["in", ["geometry-type"], ["literal", ["LineString", "Polygon"]]],
        paint: { "line-color": "#1d6fd4", "line-width": 2 },
      });
      map.addLayer({
        id: "import-preview-point",
        type: "circle",
        source: "import-preview",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": 5,
          "circle-color": "#1d6fd4",
          "circle-stroke-width": 1,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.fitBounds(
        [
          [bounds[0], bounds[1]],
          [bounds[2], bounds[3]],
        ],
        { padding: 20, maxZoom: 14, duration: 0 },
      );
    });

    return () => map.remove();
  }, [features, bounds]);

  if (!features?.length || !bounds) return null;

  return (
    <div
      ref={containerRef}
      className="survey-preview-map"
      data-testid="import-preview-map"
    />
  );
}
