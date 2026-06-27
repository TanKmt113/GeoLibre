import { useSurveyServices } from "@/core/providers";
import {
  getLayerLabelRules,
  useProjectStore,
  type LabelRule,
} from "@survey/core";
import { Button, FieldRow, Inspector, InspectorSection } from "@survey/ui";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function newRule(layerId: string): LabelRule {
  return {
    id: crypto.randomUUID(),
    layerId,
    expression: "{name}",
    priority: 1,
    halo: true,
    placement: "point",
    minScale: 10,
    maxScale: 22,
  };
}

export function LabelRulesPanel() {
  const { t } = useTranslation();
  const { bus } = useSurveyServices();
  const allLayers = useProjectStore((s) => s.layers);
  const layers = useMemo(
    () => allLayers.filter((l) => l.type === "vector"),
    [allLayers],
  );
  const updateLayer = useProjectStore((s) => s.updateLayer);

  const [layerId, setLayerId] = useState("");
  const rules = useMemo(() => {
    if (!layerId) return [];
    const layer = layers.find((l) => l.id === layerId);
    return layer ? getLayerLabelRules(layer.metadata) : [];
  }, [layerId, layers]);

  const persistRules = (next: LabelRule[]) => {
    if (!layerId) return;
    const layer = layers.find((l) => l.id === layerId);
    if (!layer) return;
    updateLayer(layerId, {
      metadata: { ...layer.metadata, labelRules: next },
    });
    bus.publish("labels.rules-changed", { layerId, count: next.length });
  };

  const addRule = () => {
    if (!layerId) return;
    persistRules([...rules, newRule(layerId)]);
  };

  const updateRule = (id: string, patch: Partial<LabelRule>) => {
    persistRules(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRule = (id: string) => {
    persistRules(rules.filter((r) => r.id !== id));
  };

  return (
    <Inspector>
      <InspectorSection title={t("labels.title", "Label rules")}>
        <FieldRow label={t("labels.layer", "Layer")}>
          <select
            className="survey-input w-full"
            value={layerId}
            onChange={(e) => setLayerId(e.target.value)}
            data-testid="label-layer-select"
          >
            <option value="">{t("labels.pickLayer", "Select layer…")}</option>
            {layers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </FieldRow>
        <Button size="sm" onClick={addRule} disabled={!layerId} data-testid="label-add-rule">
          {t("labels.addRule", "Add rule")}
        </Button>
      </InspectorSection>

      {rules.map((rule) => (
        <InspectorSection key={rule.id} title={t("labels.rule", "Rule")}>
          <FieldRow label={t("labels.expression", "Expression")}>
            <input
              className="survey-input w-full"
              value={rule.expression}
              onChange={(e) => updateRule(rule.id, { expression: e.target.value })}
              placeholder="{name}"
            />
          </FieldRow>
          <FieldRow label={t("labels.placement", "Placement")}>
            <select
              className="survey-input w-full"
              value={rule.placement}
              onChange={(e) =>
                updateRule(rule.id, {
                  placement: e.target.value as LabelRule["placement"],
                })
              }
            >
              <option value="point">point</option>
              <option value="line">line</option>
              <option value="polygon">polygon</option>
            </select>
          </FieldRow>
          <div className="grid grid-cols-2 gap-2">
            <FieldRow label={t("labels.minZoom", "Min zoom")}>
              <input
                type="number"
                className="survey-input w-full"
                value={rule.minScale ?? ""}
                onChange={(e) =>
                  updateRule(rule.id, {
                    minScale: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </FieldRow>
            <FieldRow label={t("labels.maxZoom", "Max zoom")}>
              <input
                type="number"
                className="survey-input w-full"
                value={rule.maxScale ?? ""}
                onChange={(e) =>
                  updateRule(rule.id, {
                    maxScale: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </FieldRow>
          </div>
          <FieldRow label={t("labels.priority", "Priority")}>
            <input
              type="number"
              className="survey-input w-full"
              value={rule.priority}
              onChange={(e) => updateRule(rule.id, { priority: Number(e.target.value) })}
            />
          </FieldRow>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="survey-checkbox"
              checked={rule.halo}
              onChange={(e) => updateRule(rule.id, { halo: e.target.checked })}
            />
            {t("labels.halo", "Text halo")}
          </label>
          <Button size="sm" variant="ghost" onClick={() => removeRule(rule.id)}>
            {t("labels.remove", "Remove")}
          </Button>
        </InspectorSection>
      ))}
    </Inspector>
  );
}
