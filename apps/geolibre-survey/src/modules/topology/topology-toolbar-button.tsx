import { TopologyToolsPanel } from "@/modules/topology/topology-tools-panel";
import { Button, Dialog } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function TopologyToolbarButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
        data-testid="toolbar-topology"
      >
        {t("topology.toolbar", "Topology")}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("topology.title", "Topology tools")}
        testId="topology-dialog"
        wide
      >
        <TopologyToolsPanel />
      </Dialog>
    </>
  );
}
