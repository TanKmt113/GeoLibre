import type maplibregl from "maplibre-gl";

export interface BoxSelectHandlers {
  onComplete: (bbox: [number, number, number, number]) => void;
  /** When provided, box drag starts only if this returns true (e.g. selection mode is "box"). */
  canStart?: (e: maplibregl.MapMouseEvent) => boolean;
}

export function attachBoxSelect(
  map: maplibregl.Map,
  handlers: BoxSelectHandlers,
): () => void {
  let start: maplibregl.Point | null = null;
  const canvas = map.getCanvas();
  const box = document.createElement("div");
  box.style.cssText =
    "position:absolute;border:2px dashed #3b82f6;background:rgba(59,130,246,0.1);pointer-events:none;display:none;z-index:10";

  const parent = canvas.parentElement;
  parent?.appendChild(box);

  const onMouseDown = (e: maplibregl.MapMouseEvent) => {
    if (handlers.canStart) {
      if (!handlers.canStart(e)) return;
    } else if (e.originalEvent.shiftKey !== true) {
      return;
    }
    e.preventDefault();
    start = e.point;
    box.style.display = "block";
    box.style.left = `${start.x}px`;
    box.style.top = `${start.y}px`;
    box.style.width = "0";
    box.style.height = "0";
  };

  const onMouseMove = (e: maplibregl.MapMouseEvent) => {
    if (!start) return;
    const x = Math.min(start.x, e.point.x);
    const y = Math.min(start.y, e.point.y);
    const w = Math.abs(e.point.x - start.x);
    const h = Math.abs(e.point.y - start.y);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
  };

  const onMouseUp = (e: maplibregl.MapMouseEvent) => {
    if (!start) return;
    const sw = map.unproject([Math.min(start.x, e.point.x), Math.max(start.y, e.point.y)]);
    const ne = map.unproject([Math.max(start.x, e.point.x), Math.min(start.y, e.point.y)]);
    handlers.onComplete([sw.lng, sw.lat, ne.lng, ne.lat]);
    start = null;
    box.style.display = "none";
  };

  map.on("mousedown", onMouseDown);
  map.on("mousemove", onMouseMove);
  map.on("mouseup", onMouseUp);

  return () => {
    map.off("mousedown", onMouseDown);
    map.off("mousemove", onMouseMove);
    map.off("mouseup", onMouseUp);
    box.remove();
  };
}
