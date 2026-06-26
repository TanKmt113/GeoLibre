import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  createDefaultLayer,
  getRootLayers,
  useAppStore,
  useProjectStore,
  type LayerNode,
  type LayerType,
} from "@survey/core";
import { Button, Panel } from "@survey/ui";
import { useTranslation } from "react-i18next";
import { useSurveyServices } from "@/core/providers";
import {
  createAddLayerCommand,
  createDeleteLayerCommand,
  createSetOpacityCommand,
  createSetVisibilityCommand,
} from "@survey/core";

function SortableLayerItem({ layer }: { layer: LayerNode }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: layer.id });
  const selectedLayerId = useAppStore((s) => s.selectedLayerId);
  const setSelectedLayerId = useAppStore((s) => s.setSelectedLayerId);
  const { commands } = useSurveyServices();
  const layers = useProjectStore((s) => s.layers);
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-1 border-b border-[var(--survey-border)] px-2 py-1.5 ${
        selectedLayerId === layer.id ? "bg-[var(--survey-panel-header)]" : ""
      }`}
      data-testid="layer-row"
      data-layer-name={layer.name}
      onClick={() => setSelectedLayerId(layer.id)}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="cursor-grab text-[var(--survey-text-muted)]"
          {...attributes}
          {...listeners}
        >
          ⠿
        </button>
        <input
          type="checkbox"
          checked={layer.visible}
          onChange={(e) => {
            void commands.execute(
              createSetVisibilityCommand(
                layer.id,
                e.target.checked,
                layer.visible,
              ),
            );
          }}
        />
        <span className="flex-1 truncate text-sm">{layer.name}</span>
        <span className="text-xs text-[var(--survey-text-muted)]">
          {layer.type}
        </span>
        <button
          type="button"
          className="text-xs text-red-600"
          onClick={(e) => {
            e.stopPropagation();
            void commands.execute(
              createDeleteLayerCommand(layer.id, layer),
            );
          }}
        >
          ✕
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(layer.opacity * 100)}
        onChange={(e) => {
          const opacity = Number(e.target.value) / 100;
          void commands.execute(
            createSetOpacityCommand(layer.id, opacity, layer.opacity),
          );
        }}
      />
    </div>
  );
}

export function LayerPanel() {
  const { t } = useTranslation();
  const layers = useProjectStore((s) => s.layers);
  const rootLayers = getRootLayers(layers);
  const { commands } = useSurveyServices();
  const sensors = useSensors(useSensor(PointerSensor));

  const addLayer = (type: LayerType) => {
    const layer = createDefaultLayer(type, `${type}-${layers.length + 1}`, layers.length);
    void commands.execute(createAddLayerCommand(layer));
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeLayer = layers.find((l) => l.id === active.id);
    const overLayer = layers.find((l) => l.id === over.id);
    if (!activeLayer || !overLayer) return;
    useProjectStore.getState().updateLayer(activeLayer.id, {
      order: overLayer.order,
    });
  };

  return (
    <Panel title={t("layer.panel")} data-testid="layer-panel">
      <div className="flex flex-wrap gap-1 border-b border-[var(--survey-border)] p-2">
        {(["basemap", "vector", "raster", "temporary", "group"] as LayerType[]).map(
          (type) => (
            <Button
              key={type}
              size="sm"
              onClick={() => addLayer(type)}
              data-testid={`layer-add-${type}`}
            >
              {t(`layer.${type === "basemap" ? "basemap" : type}`)}
            </Button>
          ),
        )}
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext
          items={rootLayers.map((l) => l.id)}
          strategy={verticalListSortingStrategy}
        >
          {rootLayers.map((layer) => (
            <SortableLayerItem key={layer.id} layer={layer} />
          ))}
        </SortableContext>
      </DndContext>
    </Panel>
  );
}
