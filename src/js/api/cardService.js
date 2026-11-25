import { api } from "./http.js";
import { endpoints } from "./endpoints.js";
import { apiCache } from "../core/cache.js";

export class CardService {
  constructor(httpClient = api, cache = apiCache) {
    this.http = httpClient;
    this.cache = cache;
  }

  async getCards({ bypassCache = false } = {}) {
    const cacheKey = "cards:all";
    if (!bypassCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const res = await this.http.get(endpoints.cards);
    this.cache.set(cacheKey, res.data);
    return res.data;
  }

  async updateCard(id, patch) {
    const res = await this.http.patch(endpoints.cardById(id), patch);
    this.cache.invalidatePrefix("cards:");
    return res.data;
  }

  async getCashback({ bypassCache = false } = {}) {
    const cacheKey = "cashback:1";
    if (!bypassCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const res = await this.http.get(endpoints.cashback);
    this.cache.set(cacheKey, res.data);
    return res.data;
  }

  async updateCashback(patch) {
    const res = await this.http.patch(endpoints.cashback, patch);
    this.cache.invalidate("cashback:1");
    return res.data;
  }
}

export const cardService = new CardService();
