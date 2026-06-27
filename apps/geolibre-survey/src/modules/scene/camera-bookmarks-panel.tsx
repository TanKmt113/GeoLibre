import { useSurveyServices } from "@/core/providers";
import { useSceneStore } from "@survey/core";
import { Button } from "@survey/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CameraBookmarksPanel() {
  const { t } = useTranslation();
  const { scene } = useSurveyServices();
  const bookmarks = useSceneStore((s) => s.bookmarks);
  const activeId = useSceneStore((s) => s.activeBookmarkId);
  const [name, setName] = useState("");

  const onSave = () => {
    const label = name.trim() || t("scene.bookmark.defaultName");
    scene.saveBookmark(label);
    setName("");
  };

  return (
    <div className="flex flex-col gap-2 p-2 text-sm">
      <div className="flex gap-1">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("scene.bookmark.namePlaceholder")}
          className="h-8 flex-1 rounded-md border border-[var(--survey-border)] bg-[var(--survey-surface)] px-2 text-sm"
        />
        <Button size="sm" onClick={onSave}>
          {t("scene.bookmark.save")}
        </Button>
      </div>
      <ul className="max-h-48 space-y-1 overflow-y-auto">
        {bookmarks.length === 0 ? (
          <li className="text-muted-foreground">{t("scene.bookmark.empty")}</li>
        ) : (
          bookmarks.map((bm) => (
            <li key={bm.id} className="flex items-center gap-1">
              <Button
                size="sm"
                variant={activeId === bm.id ? "default" : "ghost"}
                className="flex-1 justify-start"
                onClick={() => scene.restoreBookmark(bm.id)}
              >
                {bm.name}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => scene.removeBookmark(bm.id)}
                aria-label={t("scene.bookmark.delete")}
              >
                ×
              </Button>
            </li>
          ))
        )}
      </ul>
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" onClick={() => scene.applyPreset("top")}>
          {t("scene.preset.top")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => scene.applyPreset("north")}>
          {t("scene.preset.north")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => scene.applyPreset("oblique")}>
          {t("scene.preset.oblique")}
        </Button>
      </div>
    </div>
  );
}
