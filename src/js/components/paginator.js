import { el, qs } from "../core/utils.js";

/**
 * Class-based Paginator component driven by total item count and page size.
 */
export class Paginator {
  constructor(navElement, { onPageChange } = {}) {
    this.nav = navElement;
    this.onPageChange = onPageChange;
    this.prevBtn = navElement ? qs("[data-page-prev]", navElement) : null;
    this.nextBtn = navElement ? qs("[data-page-next]", navElement) : null;
    this.pagesList = navElement ? qs("[data-page-numbers]", navElement) : null;
    this.currentPage = 1;
    this.totalPages = 1;
    this._bindEvents();
  }

  _bindEvents() {
    if (!this.nav) {
      return;
    }

    if (this.prevBtn) {
      this.prevBtn.addEventListener("click", () => {
        if (this.currentPage > 1 && this.onPageChange) {
          this.onPageChange(this.currentPage - 1);
        }
      });
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener("click", () => {
        if (this.currentPage < this.totalPages && this.onPageChange) {
          this.onPageChange(this.currentPage + 1);
        }
      });
    }

    if (this.pagesList) {
      this.pagesList.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-page-num]");
        if (!btn) {
          return;
        }
        const target = Number(btn.dataset.pageNum);
        if (target !== this.currentPage && this.onPageChange) {
          this.onPageChange(target);
        }
      });
    }
  }

  render({ page = 1, total = 0, limit = 6 }) {
    if (!this.nav) {
      return;
    }
    this.totalPages = Math.max(1, Math.ceil(total / limit));
    this.currentPage = Math.min(Math.max(1, page), this.totalPages);

    if (this.prevBtn) {
      this.prevBtn.disabled = this.currentPage <= 1;
    }
    if (this.nextBtn) {
      this.nextBtn.disabled = this.currentPage >= this.totalPages;
    }

    if (!this.pagesList) {
      return;
    }
    this.pagesList.innerHTML = "";

    for (let i = 1; i <= this.totalPages; i += 1) {
      const isActive = i === this.currentPage;
      const btn = el("button", {
        type: "button",
        className: `sb-pagination__btn${isActive ? " sb-pagination__btn--active" : ""}`,
        dataset: { pageNum: i },
        textContent: String(i)
      });
      if (isActive) {
        btn.setAttribute("aria-current", "page");
      }
      this.pagesList.append(el("li", {}, [btn]));
    }
  }
}
