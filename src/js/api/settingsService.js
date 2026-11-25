import { api } from "./http.js";
import { endpoints } from "./endpoints.js";
import { apiCache } from "../core/cache.js";

export class SettingsService {
  constructor(httpClient = api, cache = apiCache) {
    this.http = httpClient;
    this.cache = cache;
  }

  async getSettings({ bypassCache = false } = {}) {
    const cacheKey = "settings:1";
    if (!bypassCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const res = await this.http.get(endpoints.settings);
    this.cache.set(cacheKey, res.data);
    return res.data;
  }

  async updateSettings(patch) {
    const res = await this.http.patch(endpoints.settings, patch);
    this.cache.invalidate("settings:1");
    return res.data;
  }

  async getRecipients() {
    const cacheKey = "recipients:all";
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const res = await this.http.get(endpoints.recipients);
    this.cache.set(cacheKey, res.data);
    return res.data;
  }
}

export const settingsService = new SettingsService();
