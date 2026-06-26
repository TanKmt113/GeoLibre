import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
} from "../types/settings.js";
import { STORAGE_PREFIX } from "../types/index.js";

const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;

export class SettingsRepository {
  load(): AppSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return DEFAULT_APP_SETTINGS;
      return { ...DEFAULT_APP_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_APP_SETTINGS;
    }
  }

  save(settings: AppSettings): void {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
}
