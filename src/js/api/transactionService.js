import { api } from "./http.js";
import { endpoints } from "./endpoints.js";
import { apiCache } from "../core/cache.js";

const SORT_MAP = {
  date_desc: { _sort: "date", _order: "desc" },
  date_asc: { _sort: "date", _order: "asc" },
  amount_desc: { _sort: "amount", _order: "desc" },
  amount_asc: { _sort: "amount", _order: "asc" }
};

export class TransactionService {
  constructor(httpClient = api, cache = apiCache) {
    this.http = httpClient;
    this.cache = cache;
  }

  async getList({
    page = 1,
    limit = 6,
    type = "all",
    category = "all",
    q = "",
    sort = "date_desc"
  } = {}) {
    const sortConfig = SORT_MAP[sort] || SORT_MAP.date_desc;
    const params = {
      _page: page,
      _limit: limit,
      _sort: sortConfig._sort,
      _order: sortConfig._order
    };

    if (type === "income" || type === "expense") {
      params.type = type;
    } else if (type === "starred") {
      params.starred = true;
    }

    if (category && category !== "all") {
      params.category = category;
    }

    if (q && q.trim()) {
      params.q = q.trim();
    }

    const cacheKey = `tx:list:${JSON.stringify(params)}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const res = await this.http.get(endpoints.transactions, { params });
    const headerTotal = Number(res.headers["x-total-count"]);
    const total = Number.isFinite(headerTotal) && headerTotal >= 0 ? headerTotal : res.data.length;
    const result = { items: res.data, total };

    this.cache.set(cacheKey, result);
    return result;
  }

  async getAll({ bypassCache = false } = {}) {
    const cacheKey = "tx:all";
    if (!bypassCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const res = await this.http.get(endpoints.transactions, {
      params: { _sort: "date", _order: "desc" }
    });
    this.cache.set(cacheKey, res.data);
    return res.data;
  }

  async getById(id) {
    const cacheKey = `tx:item:${id}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const res = await this.http.get(endpoints.transactionById(id));
    this.cache.set(cacheKey, res.data);
    return res.data;
  }

  async create(payload) {
    const res = await this.http.post(endpoints.transactions, payload);
    this.cache.invalidatePrefix("tx:");
    return res.data;
  }

  async toggleStar(id, starred) {
    const res = await this.http.patch(endpoints.transactionById(id), { starred });
    this.cache.invalidatePrefix("tx:");
    return res.data;
  }
}

export const transactionService = new TransactionService();
