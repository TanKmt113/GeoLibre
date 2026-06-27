import { useSurveyServices } from "@/core/providers";
import {
  useCadStore,
  useNotificationStore,
  useProjectStore,
  type LayerNode,
  type LayerStateEntry,
} from "@survey/core";
import type { CadLayerMetadata } from "@survey/cad";
import {
  aciToHex,
  applyAllCadLayerStatesToProject,
  applyCadLayerStateToProject,
} from "@survey/cad";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

const ACI_COLORS = [1, 2, 3, 4, 5, 6, 7] as const;
const LINETYPES = ["CONTINUOUS", "DASHED", "DASHDOT", "DOT"] as const;

type CadLayer = LayerNode & {
  metadata: LayerNode["metadata"] & { cadMetadata: CadLayerMetadata };
};

function isCadLayer(layer: LayerNode): layer is CadLayer {
  return Boolean((layer.metadata as { cadMetadata?: CadLayerMetadata }).cadMetadata);
}

function patchCadLayer(layerId: string, patch: Partial<LayerStateEntry>): void {
  useCadStore.getState().setLayerState(layerId, patch);
  applyCadLayerStateToProject(layerId);
}

export function CadLayerManagerPanel() {
  const { t } = useTranslation();
  const { bus } = useSurveyServices();
  const addToast = useNotificationStore((s) => s.addToast);
  const layers = useProjectStore((s) => s.layers);
  const layerStates = useCadStore((s) => s.layerStates);
  const snapshots = useCadStore((s) => s.snapshots);

  const [filter, setFilter] = useState("");
  const [groupByDrawing, setGroupByDrawing] = useState(true);
  const [snapshotName, setSnapshotName] = useState("");

  const cadLayers = useMemo(
    () => layers.filter(isCadLayer),
    [layers],
  );

  useEffect(() => {
    for (const layer of cadLayers) {
      const cad = layer.metadata.cadMetadata;
      useCadStore.getState().ensureLayerState(layer.id, {
        visible: layer.visible,
        frozen: cad.frozen,
        locked: cad.locked,
        color: cad.color,
        linetype: cad.linetype,
        lineweight: cad.lineweight,
        opacity: layer.opacity,
      });
    }
  }, [cadLayers]);

  useEffect(() => {
    const unsub = bus.subscribe("edit.blocked", ({ reason, layerId }) => {
      const layer = layers.find((l) => l.id === layerId);
      const name = layer?.name ?? layerId ?? "";
      if (reason === "locked") {
        addToast(t("cadLayer.blockedLocked", { name }), "warning");
      } else if (reason === "frozen") {
        addToast(t("cadLayer.blockedFrozen", { name }), "warning");
      }
    });
    return unsub;
  }, [bus, layers, addToast, t]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return cadLayers;
    return cadLayers.filter((l) => {
      const cadName = l.metadata.cadMetadata.cadLayerName.toLowerCase();
      return l.name.toLowerCase().includes(q) || cadName.includes(q);
    });
  }, [cadLayers, filter]);

  const groups = useMemo(() => {
    if (!groupByDrawing) return [{ key: "all", label: t("cadLayer.allLayers"), items: filtered }];
    const map = new Map<string, CadLayer[]>();
    for (const layer of filtered) {
      const key = layer.metadata.cadMetadata.sourceDrawingId ?? "default";
      const list = map.get(key) ?? [];
      list.push(layer);
      map.set(key, list);
    }
    return [...map.entries()].map(([key, items]) => ({
      key,
      label: t("cadLayer.drawingGroup", { id: key.slice(0, 8) }),
      items,
    }));
  }, [filtered, groupByDrawing, t]);

  const saveSnapshot = () => {
    const name = snapshotName.trim() || t("cadLayer.snapshotDefault");
    useCadStore.getState().saveSnapshot(name);
    setSnapshotName("");
    addToast(t("cadLayer.snapshotSaved"), "success");
  };

  const restoreSnapshot = (id: string) => {
    useCadStore.getState().restoreSnapshot(id);
    applyAllCadLayerStatesToProject();
    addToast(t("cadLayer.snapshotRestored"), "success");
  };

  return (
    <Inspector>
      <InspectorSection title={t("cadLayer.title")}>
        <FieldRow label={t("cadLayer.filter")}>
          <input
            className="survey-input w-full"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t("cadLayer.filterPlaceholder")}
            data-testid="cad-layer-filter"
          />
        </FieldRow>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="survey-checkbox"
            checked={groupByDrawing}
            onChange={(e) => setGroupByDrawing(e.target.checked)}
          />
          {t("cadLayer.groupByDrawing")}
        </label>
      </InspectorSection>

      {cadLayers.length === 0 ? (
        <p className="px-3 py-4 text-sm text-[var(--survey-text-muted)]">
          {t("cadLayer.empty")}
        </p>
      ) : (
        groups.map((group) => (
          <InspectorSection key={group.key} title={group.label}>
            {group.items.map((layer) => (
              <CadLayerRow
                key={layer.id}
                layer={layer}
                state={layerStates.get(layer.id)}
                onPatch={(patch) => patchCadLayer(layer.id, patch)}
                onToggle={(fn) => {
                  fn(layer.id);
                  applyCadLayerStateToProject(layer.id);
                }}
                t={t}
              />
            ))}
          </InspectorSection>
        ))
      )}

      <InspectorSection title={t("cadLayer.snapshots")}>
        <FieldRow label={t("cadLayer.snapshotName")}>
          <input
            className="survey-input w-full"
            value={snapshotName}
            onChange={(e) => setSnapshotName(e.target.value)}
          />
        </FieldRow>
        <Button size="sm" onClick={saveSnapshot} data-testid="cad-snapshot-save">
          {t("cadLayer.saveSnapshot")}
        </Button>
        {snapshots.length === 0 ? (
          <p className="text-xs text-[var(--survey-text-muted)]">{t("cadLayer.noSnapshots")}</p>
        ) : (
          <ul className="space-y-1">
            {snapshots.map((snap) => (
              <li key={snap.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{snap.name}</span>
                <Button size="sm" variant="ghost" onClick={() => restoreSnapshot(snap.id)}>
                  {t("cadLayer.restore")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => useCadStore.getState().deleteSnapshot(snap.id)}
                >
                  {t("cadLayer.delete")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </InspectorSection>
    </Inspector>
  );
}

interface CadLayerRowProps {
  layer: CadLayer;
  state: LayerStateEntry | undefined;
  onPatch: (patch: Partial<LayerStateEntry>) => void;
  onToggle: (fn: (layerId: string) => void) => void;
  t: ReturnType<typeof useTranslation>["t"];
}

function CadLayerRow({ layer, state, onPatch, onToggle, t }: CadLayerRowProps) {
  const cad = layer.metadata.cadMetadata;
  const color = state?.color ?? cad.color ?? 5;
  const opacity = Math.round((state?.opacity ?? layer.opacity) * 100);

  return (
    <div
      className="mb-2 rounded border border-[var(--survey-border-subtle)] p-2"
      data-testid="cad-layer-row"
      data-cad-name={cad.cadLayerName}
    >
      <div className="mb-1 truncate text-sm font-medium">{cad.cadLayerName}</div>
      <div className="flex flex-wrap gap-2 text-xs">
        <ToggleChip
          label={t("cadLayer.visible")}
          checked={state?.visible ?? true}
          onChange={() => onToggle((id) => useCadStore.getState().toggleVisibility(id))}
        />
        <ToggleChip
          label={t("cadLayer.frozen")}
          checked={state?.frozen ?? false}
          onChange={() => onToggle((id) => useCadStore.getState().toggleFrozen(id))}
        />
        <ToggleChip
          label={t("cadLayer.locked")}
          checked={state?.locked ?? false}
          onChange={() => onToggle((id) => useCadStore.getState().toggleLocked(id))}
        />
      </div>
      <FieldRow label={t("cadLayer.color")}>
        <div className="flex flex-wrap gap-1">
          {ACI_COLORS.map((aci) => (
            <button
              key={aci}
              type="button"
              title={String(aci)}
              className={`h-6 w-6 rounded border ${color === aci ? "ring-2 ring-[var(--survey-accent)]" : ""}`}
              style={{ backgroundColor: aciToHex(aci) }}
              onClick={() => onPatch({ color: aci })}
            />
          ))}
        </div>
      </FieldRow>
      <FieldRow label={t("cadLayer.linetype")}>
        <select
          className="survey-input w-full"
          value={state?.linetype ?? cad.linetype ?? "CONTINUOUS"}
          onChange={(e) => onPatch({ linetype: e.target.value })}
        >
          {LINETYPES.map((lt) => (
            <option key={lt} value={lt}>
              {lt}
            </option>
          ))}
        </select>
      </FieldRow>
      <FieldRow label={t("cadLayer.lineweight")}>
        <input
          type="number"
          className="survey-input w-full"
          min={0}
          max={500}
          value={state?.lineweight ?? cad.lineweight ?? 25}
          onChange={(e) => onPatch({ lineweight: Number(e.target.value) })}
        />
      </FieldRow>
      <FieldRow label={t("cadLayer.opacity")}>
        <input
          type="range"
          className="survey-range w-full"
          min={0}
          max={100}
          value={opacity}
          onChange={(e) => onPatch({ opacity: Number(e.target.value) / 100 })}
        />
      </FieldRow>
    </div>
  );
}

function ToggleChip({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      className={`rounded px-2 py-0.5 ${checked ? "bg-[var(--survey-accent)] text-white" : "bg-[var(--survey-panel-header)]"}`}
      onClick={onChange}
    >
      {label}
    </button>
  );
}
