import { useAppStore, useProjectStore } from "@survey/core";
import { Dialog } from "@survey/ui";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";

export function SettingsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const setTheme = useAppStore((s) => s.setTheme);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const projectSettings = useProjectStore((s) => s.settings);
  const setProjectSettings = useProjectStore((s) => s.setSettings);

  return (
    <Dialog open={open} onClose={onClose} title={t("settings.title")}>
      <div className="space-y-4 text-sm">
        <label className="block">
          {t("settings.theme")}
          <select
            className="mt-1 w-full rounded border px-2 py-1"
            value={settings.theme}
            onChange={(e) =>
              setTheme(e.target.value as "light" | "dark" | "system")
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </label>
        <label className="block">
          {t("settings.language")}
          <select
            className="mt-1 w-full rounded border px-2 py-1"
            value={settings.language}
            onChange={(e) => {
              const lang = e.target.value as "vi" | "en";
              setLanguage(lang);
              void i18n.changeLanguage(lang);
            }}
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.performance.showFps}
            onChange={(e) =>
              setSettings({
                performance: {
                  ...settings.performance,
                  showFps: e.target.checked,
                },
              })
            }
          />
          {t("settings.fps")}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={projectSettings.developerMode}
            onChange={(e) => setProjectSettings({ developerMode: e.target.checked })}
            data-testid="settings-developer-mode"
          />
          {t("settings.developerMode", "Developer mode")}
        </label>
        <label className="block text-[var(--survey-text-muted)]">
          {t("settings.coordinate")}
          <input
            disabled
            className="mt-1 w-full rounded border px-2 py-1 opacity-60"
            value={t("settings.vn2000")}
          />
        </label>
      </div>
    </Dialog>
  );
}
