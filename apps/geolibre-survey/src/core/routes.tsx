import { ProjectGallery } from "@/modules/project/project-gallery";
import { WorkspacePage } from "@/modules/layout/workspace-page";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProjectGallery />} />
        <Route path="/workspace/:projectId" element={<WorkspacePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
