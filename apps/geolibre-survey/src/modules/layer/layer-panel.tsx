import {
  createDefaultLayer,
  getRootLayers,
  useProjectStore,
  type LayerType,
} from "@survey/core";
import { createAddLayerCommand } from "@survey/core";
import { Button, Panel } from "@survey/ui";
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { openImportFilePicker } from "@/modules/import/import-file-picker";
import { LayerRow } from "@/modules/layer/layer-row";
import { IconPlus, IconUpload } from "@/components/icons";
import { useTranslation } from "react-i18next";
import { useSurveyServices } from "@/core/providers";

const ADD_TYPES: LayerType[] = [
  "basemap",
  "vector",
  "raster",
  "temporary",
  "group",
  "folder",
];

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
    useProjectStore.getState().updateLayer(activeLayer.id, { order: overLayer.order });
  };

  return (
    <Panel title={t("layer.panel")} data-testid="layer-panel">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--survey-border)] p-2.5">
        <Button
          size="sm"
          variant="primary"
          onClick={() => openImportFilePicker()}
          data-testid="layer-import-btn"
        >
          <span className="mr-1 inline-flex"><IconUpload /></span>
          {t("import.open", "Import")}
        </Button>
        <div className="mx-0.5 h-5 w-px bg-[var(--survey-border)]" />
        {ADD_TYPES.map((type) => (
          <Button
            key={type}
            size="sm"
            variant="ghost"
            onClick={() => addLayer(type)}
            data-testid={`layer-add-${type}`}
          >
            <span className="mr-0.5 inline-flex opacity-60"><IconPlus /></span>
            {t(`layer.${type === "basemap" ? "basemap" : type}`, type)}
          </Button>
        ))}
      </div>
      {rootLayers.length === 0 ? (
        <p className="p-4 text-center text-sm text-[var(--survey-text-muted)]">
          {t("layer.empty", "No layers yet — import data or add a layer")}
        </p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={layers.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            {rootLayers.map((layer) => (
              <LayerRow key={layer.id} layer={layer} />
            ))}
          </SortableContext>
        </DndContext>
      )}
    </Panel>
  );
}
