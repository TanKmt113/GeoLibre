import type { LayerNode, LayerStats } from "@survey/core";
import {
  getChildren,
  useAppStore,
  useAttributeStore,
  useProjectStore,
} from "@survey/core";
import {
  createDeleteLayerCommand,
  createSetOpacityCommand,
  createSetVisibilityCommand,
  createZoomToLayerCommand,
} from "@survey/core";
import { IconButton } from "@survey/ui";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslation } from "react-i18next";
import { useSurveyServices } from "@/core/providers";
import { IconFolder, IconGrip, IconTable, IconTrash, IconZoom } from "@/components/icons";

interface LayerRowProps {
  layer: LayerNode;
  depth?: number;
}

export function LayerRow({ layer, depth = 0 }: LayerRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: layer.id });
  const selectedLayerId = useAppStore((s) => s.selectedLayerId);
  const setSelectedLayerId = useAppStore((s) => s.setSelectedLayerId);
  const { commands } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const openAttributeTable = useAttributeStore((s) => s.openForLayer);
  const { t } = useTranslation();

  const isGroup = layer.type === "group" || layer.type === "folder";
  const children = isGroup ? getChildren(layers, layer.id) : [];
  const selected = selectedLayerId === layer.id;

  const zoomToLayer = () => {
    const stats = (layer.metadata as { stats?: LayerStats }).stats;
    if (!stats?.bounds) return;
    const prevView = useProjectStore.getState().mapView;
    void commands.execute(
      createZoomToLayerCommand(layer.id, stats.bounds, prevView),
    );
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={{
          transform: CSS.Transform.toString(transform),
          transition,
          paddingLeft: `${depth * 14 + 8}px`,
        }}
        className={`group border-b border-[var(--survey-border-subtle)] transition-colors ${
          selected
            ? "border-l-2 border-l-[var(--survey-accent-line)] bg-[var(--survey-layer-active)]"
            : "border-l-2 border-l-transparent hover:bg-[var(--survey-layer-hover)]"
        }`}
        data-testid="layer-row"
        data-layer-name={layer.name}
        onClick={() => setSelectedLayerId(layer.id)}
      >
        <div className="flex items-center gap-1.5 px-2 py-2">
          {!isGroup ? (
            <button
              type="button"
              className="cursor-grab text-[var(--survey-text-muted)] opacity-60 hover:opacity-100"
              {...attributes}
              {...listeners}
            >
              <IconGrip />
            </button>
          ) : (
            <span className="flex h-6 w-6 items-center justify-center text-[var(--survey-text-muted)]">
              <IconFolder />
            </span>
          )}
          <input
            type="checkbox"
            className="survey-checkbox"
            checked={layer.visible}
            onChange={(e) => {
              void commands.execute(
                createSetVisibilityCommand(layer.id, e.target.checked, layer.visible),
              );
            }}
            onClick={(e) => e.stopPropagation()}
          />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{layer.name}</span>
          <span className="rounded bg-[var(--survey-panel-header)] px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[var(--survey-text-muted)]">
            {layer.type}
          </span>
          {layer.type === "vector" && (
            <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <IconButton
                label={t("layer.zoomTo", "Zoom to layer")}
                onClick={(e) => {
                  e.stopPropagation();
                  zoomToLayer();
                }}
              >
                <IconZoom />
              </IconButton>
              <IconButton
                label={t("attribute.open", "Open attribute table")}
                onClick={(e) => {
                  e.stopPropagation();
                  openAttributeTable(layer.id);
                }}
              >
                <IconTable />
              </IconButton>
            </div>
          )}
          <IconButton
            label={t("layer.delete", "Delete layer")}
            variant="danger"
            className="opacity-0 group-hover:opacity-100"
            onClick={(e) => {
              e.stopPropagation();
              void commands.execute(createDeleteLayerCommand(layer.id, layer));
            }}
          >
            <IconTrash />
          </IconButton>
        </div>
        {!isGroup && (
          <div className="px-3 pb-2 pl-9">
            <input
              type="range"
              className="survey-range"
              min={0}
              max={100}
              value={Math.round(layer.opacity * 100)}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                const opacity = Number(e.target.value) / 100;
                void commands.execute(
                  createSetOpacityCommand(layer.id, opacity, layer.opacity),
                );
              }}
            />
          </div>
        )}
      </div>
      {children.map((child) => (
        <LayerRow key={child.id} layer={child} depth={depth + 1} />
      ))}
    </>
  );
}
