import { transactionService } from "../api/transactionService.js";
import { ListView } from "../components/listView.js";
import { Paginator } from "../components/paginator.js";
import { ReceiptView } from "../components/receiptView.js";
import { HashRouter } from "../core/router.js";
import { Store } from "../core/store.js";
import { debounce, el, qs, qsa, toast } from "../core/utils.js";

const PAGE_LIMIT = 6;

export class TransactionsController {
  constructor() {
    this.store = new Store({
      items: [],
      total: 0,
      counts: { all: 0, income: 0, expense: 0, starred: 0 },
      page: 1,
      type: "all",
      category: "all",
      q: "",
      sort: "date_desc",
      selectedId: null,
      selectedItem: null,
      loading: true,
      error: null
    });

    this.requestSequence = 0;
    this.router = new HashRouter("/list");

    this.searchForm = qs("[data-tx-search-form]");
    this.searchInput = qs("[data-tx-search]");
    this.categorySelect = qs("[data-filter-category]");
    this.sortSelect = qs("[data-tx-sort]");
    this.periodEl = qs("[data-tx-period]");
    this.statusEl = qs("[data-tx-status]");
    this.feedbackEl = qs("[data-tx-feedback]");

    this.listView = new ListView(qs("[data-tx-list]"), {
      onSelect: (id) => this.selectItem(id),
      onToggleStar: (id) => this.handleToggleStar(id)
    });

    this.paginator = new Paginator(qs("[data-tx-pagination]"), {
      onPageChange: (page) => this._updateQuery({ page })
    });

    this.receiptView = new ReceiptView(qs("[data-tx-receipt]"), {
      onToggleStar: (id) => this.handleToggleStar(id)
    });
  }

  init() {
    this._bindControls();
    this.store.subscribe((state) => this._render(state));

    this.router
      .register("/list", (ctx) => this._handleRoute(ctx))
      .register("/item/:id", (ctx) => this._handleRoute(ctx));

    this._loadCounts();
    this.router.start();
  }

  _bindControls() {
    if (this.searchForm) {
      this.searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        this._updateQuery({ q: this.searchInput?.value.trim() || "", page: 1 });
      });
    }

    if (this.searchInput) {
      const debouncedSearch = debounce((value) => {
        this._updateQuery({ q: value.trim(), page: 1 });
      }, 300);

      this.searchInput.addEventListener("input", (event) => {
        debouncedSearch(event.target.value);
      });
    }

    qsa("[data-filter-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._updateQuery({ type: btn.dataset.filterType, page: 1 });
      });
    });

    if (this.categorySelect) {
      this.categorySelect.addEventListener("change", () => {
        this._updateQuery({ category: this.categorySelect.value, page: 1 });
      });
    }

    if (this.sortSelect) {
      this.sortSelect.addEventListener("change", () => {
        this._updateQuery({ sort: this.sortSelect.value, page: 1 });
      });
    }
  }

  _buildCurrentQuery(overrides = {}) {
    const state = this.store.get();
    const merged = {
      type: state.type,
      category: state.category,
      q: state.q,
      sort: state.sort,
      page: state.page,
      ...overrides
    };

    const query = {};
    if (merged.type && merged.type !== "all") {
      query.type = merged.type;
    }
    if (merged.category && merged.category !== "all") {
      query.category = merged.category;
    }
    if (merged.q) {
      query.q = merged.q;
    }
    if (merged.sort && merged.sort !== "date_desc") {
      query.sort = merged.sort;
    }
    if (merged.page && Number(merged.page) > 1) {
      query.page = Number(merged.page);
    }
    return query;
  }

  _updateQuery(overrides) {
    const state = this.store.get();
    const path = state.selectedId ? `/item/${state.selectedId}` : "/list";
    this.router.navigate(path, this._buildCurrentQuery(overrides));
  }

  selectItem(id) {
    this.router.navigate(`/item/${id}`, this._buildCurrentQuery());
  }

  /**
   * Optimistic UI toggle for starring transactions with full snapshot rollback on API error.
   */
  async handleToggleStar(id) {
    const state = this.store.get();
    const target =
      state.items.find((t) => Number(t.id) === Number(id)) ||
      (state.selectedItem && Number(state.selectedItem.id) === Number(id) ? state.selectedItem : null);

    if (!target) {
      return;
    }

    const nextStarred = !target.starred;
    const prevSnapshot = {
      items: state.items.map((t) => ({ ...t })),
      selectedItem: state.selectedItem ? { ...state.selectedItem } : null,
      counts: { ...state.counts }
    };

    const optimisticItems = state.items.map((t) =>
      Number(t.id) === Number(id) ? { ...t, starred: nextStarred } : t
    );
    const optimisticSelected =
      state.selectedItem && Number(state.selectedItem.id) === Number(id)
        ? { ...state.selectedItem, starred: nextStarred }
        : state.selectedItem;
    const optimisticCounts = {
      ...state.counts,
      starred: Math.max(0, state.counts.starred + (nextStarred ? 1 : -1))
    };

    this.store.set({
      items: optimisticItems,
      selectedItem: optimisticSelected,
      counts: optimisticCounts
    });

    try {
      await transactionService.toggleStar(id, nextStarred);
      toast.show(
        nextStarred ? `Starred "${target.merchant}"` : `Removed star from "${target.merchant}"`,
        "success"
      );

      if (state.type === "starred" && !nextStarred) {
        this.fetchTransactions();
      }
    } catch (err) {
      this.store.set(prevSnapshot);
      toast.show(`Could not save favorite — reverted (${err.message})`, "error");
    }
  }

  _handleRoute(ctx) {
    const query = ctx.query || {};
    const page = Math.max(1, Number(query.page) || 1);
    const type = query.type || "all";
    const category = query.category || "all";
    const q = query.q || "";
    const sort = query.sort || "date_desc";
    const selectedId = ctx.params?.id ? Number(ctx.params.id) : this.store.get().selectedId;

    this.store.set({ page, type, category, q, sort, selectedId });
    this._syncInputs();
    this.fetchTransactions();
  }

  _syncInputs() {
    const { type, category, q, sort } = this.store.get();
    if (this.searchInput && this.searchInput.value !== q) {
      this.searchInput.value = q;
    }
    if (this.categorySelect) {
      this.categorySelect.value = category;
    }
    if (this.sortSelect) {
      this.sortSelect.value = sort;
    }

    qsa("[data-filter-type]").forEach((btn) => {
      const isActive = btn.dataset.filterType === type;
      btn.setAttribute("aria-pressed", String(isActive));
      btn.classList.toggle("sb-btn--primary", isActive);
      btn.classList.toggle("sb-btn--secondary", !isActive);
    });
  }

  async _loadCounts() {
    try {
      const allItems = await transactionService.getAll();
      const counts = {
        all: allItems.length,
        income: allItems.filter((t) => t.type === "income").length,
        expense: allItems.filter((t) => t.type === "expense").length,
        starred: allItems.filter((t) => t.starred).length
      };
      this.store.set({ counts });
    } catch {
      // Counts error is surfaced via primary fetch
    }
  }

  async fetchTransactions() {
    const seq = ++this.requestSequence;
    const { page, type, category, q, sort } = this.store.get();
    this.store.set({ loading: true, error: null });

    try {
      const { items, total } = await transactionService.getList({
        page,
        limit: PAGE_LIMIT,
        type,
        category,
        q,
        sort
      });

      if (seq !== this.requestSequence) {
        return;
      }

      const currentSelected = this.store.get().selectedId;
      const nextSelected = currentSelected || (items[0] ? items[0].id : null);
      let selectedItem = items.find((t) => Number(t.id) === Number(nextSelected)) || null;

      if (!selectedItem && nextSelected) {
        try {
          selectedItem = await transactionService.getById(nextSelected);
        } catch {
          selectedItem = items[0] || null;
        }
      }

      this.store.set({
        items,
        total,
        selectedId: selectedItem ? selectedItem.id : nextSelected,
        selectedItem,
        loading: false,
        error: null
      });
    } catch (err) {
      if (seq !== this.requestSequence) {
        return;
      }
      this.store.set({ loading: false, error: err.message });
    }
  }

  _render(state) {
    this._renderCounts(state.counts);

    if (this.periodEl) {
      this.periodEl.textContent = `October 2026 · ${state.total} operation${state.total === 1 ? "" : "s"}`;
    }

    if (this.statusEl) {
      this.statusEl.textContent = state.loading
        ? "Loading..."
        : `Page ${state.page} of ${Math.max(1, Math.ceil(state.total / PAGE_LIMIT))}`;
    }

    if (this.feedbackEl) {
      this.feedbackEl.innerHTML = "";
      if (state.error) {
        const retryBtn = el("button", {
          type: "button",
          className: "sb-btn sb-btn--secondary sb-btn--sm",
          textContent: "Retry"
        });
        retryBtn.addEventListener("click", () => this.fetchTransactions());

        this.feedbackEl.append(
          el("div", { className: "sb-alert sb-alert--error", role: "alert" }, [
            el("span", { textContent: state.error }),
            retryBtn
          ])
        );
      }
    }

    if (state.loading) {
      this.listView.renderLoading(PAGE_LIMIT);
    } else if (!state.error) {
      this.listView.render(state.items, { selectedId: state.selectedId });
    }

    this.paginator.render({
      page: state.page,
      total: state.total,
      limit: PAGE_LIMIT
    });

    if (state.selectedItem) {
      this.receiptView.render(state.selectedItem);
    }
  }

  _renderCounts(counts) {
    const map = {
      "[data-count-all]": counts.all,
      "[data-count-income]": counts.income,
      "[data-count-expense]": counts.expense,
      "[data-count-starred]": counts.starred
    };

    Object.entries(map).forEach(([selector, val]) => {
      const node = qs(selector);
      if (node) {
        node.textContent = String(val);
      }
    });
  }
}
