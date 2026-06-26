import { GisLayout } from "@/modules/layout/gis-layout";
import { useLoadProject } from "@/modules/project/use-load-project";
import { useAutoSave } from "@/modules/project/use-auto-save";

export function WorkspacePage() {
  useLoadProject();
  useAutoSave();
  return (
    <div className="h-screen w-screen overflow-hidden">
      <GisLayout />
    </div>
  );
}
