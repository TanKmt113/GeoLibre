import { SnapSettings } from "@/modules/editor/snap-settings";
import { useEditorStore, type EditTool } from "@survey/core";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const TOOLS: EditTool[] = [
  "move",
  "rotate",
  "scale",
  "trim",
  "extend",
  "offset",
  "fillet",
  "chamfer",
];

export function EditToolbar() {
  const { t } = useTranslation();
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);

  return (
    <div className="flex flex-wrap gap-1">
      {TOOLS.map((tool) => (
        <Button
          key={tool}
          size="sm"
          variant={activeTool === tool ? "primary" : "secondary"}
          onClick={() => setActiveTool(activeTool === tool ? null : tool)}
          data-testid={`edit-tool-${tool}`}
        >
          {t(`edit.tool.${tool}`, tool)}
        </Button>
      ))}
      <Button size="sm" variant="ghost" onClick={() => setActiveTool(null)}>
        {t("edit.stop", "Stop")}
      </Button>
    </div>
  );
}

export function EditToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-edit"
      >
        {t("edit.toolbar", "Edit")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("edit.title", "CAD edit")}
        testId="edit-dialog"
        wide
      >
        <EditToolbar />
        <div className="mt-4">
          <SnapSettings />
        </div>
      </Dialog>
    </>
  );
}
