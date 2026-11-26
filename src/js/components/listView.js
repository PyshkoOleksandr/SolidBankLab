import { el, formatSignedAmount, formatTxDate } from "../core/utils.js";

/**
 * Class-based Transactions ListView using Event Delegation.
 */
export class ListView {
  constructor(container, { onSelect, onToggleStar } = {}) {
    this.container = container;
    this.onSelect = onSelect;
    this.onToggleStar = onToggleStar;
    this._bindEvents();
  }

  _bindEvents() {
    if (!this.container) {
      return;
    }

    this.container.addEventListener("click", (event) => {
      const starBtn = event.target.closest("[data-star-id]");
      if (starBtn) {
        event.stopPropagation();
        const id = Number(starBtn.dataset.starId);
        if (this.onToggleStar) {
          this.onToggleStar(id);
        }
        return;
      }

      const row = event.target.closest("[data-tx-id]");
      if (row && this.onSelect) {
        this.onSelect(Number(row.dataset.txId));
      }
    });

    this.container.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      const row = event.target.closest("[data-tx-id]");
      if (row && !event.target.closest("button") && this.onSelect) {
        event.preventDefault();
        this.onSelect(Number(row.dataset.txId));
      }
    });
  }

  renderLoading(count = 5) {
    if (!this.container) {
      return;
    }
    this.container.innerHTML = "";
    for (let i = 0; i < count; i += 1) {
      this.container.append(el("li", { className: "sb-skeleton", "aria-hidden": "true" }));
    }
  }

  render(items, { selectedId = null } = {}) {
    if (!this.container) {
      return;
    }
    this.container.innerHTML = "";

    if (!items.length) {
      const empty = el("li", { className: "sb-empty-state" }, [
        el("p", { className: "sb-empty-state__title", textContent: "No matching transactions" }),
        el("p", { textContent: "Try clearing search terms or switching category filters." })
      ]);
      this.container.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((tx) => {
      const isIncome = tx.type === "income";
      const isSelected = Number(selectedId) === Number(tx.id);

      const starBtn = el("button", {
        type: "button",
        className: "sb-tx__star",
        dataset: { starId: tx.id },
        "aria-label": tx.starred ? `Remove ${tx.merchant} from starred` : `Star ${tx.merchant}`,
        "aria-pressed": String(Boolean(tx.starred)),
        textContent: tx.starred ? "★" : "☆"
      });

      const article = el(
        "article",
        {
          className: `sb-tx sb-tx--${tx.type} sb-tx--clickable${isSelected ? " sb-tx--selected" : ""}`,
          dataset: { txId: tx.id },
          tabIndex: 0,
          role: "button",
          "aria-pressed": String(isSelected)
        },
        [
          el("span", {
            className: `sb-tx__icon${isIncome ? " sb-tx__icon--income" : ""}`,
            "aria-hidden": "true",
            textContent: isIncome ? "↙" : "↗"
          }),
          el("div", { className: "sb-tx__info" }, [
            el("h3", { className: "sb-tx__merchant", textContent: tx.merchant }),
            el("p", {
              className: "sb-tx__meta",
              textContent: `${tx.category} · MCC ${tx.mcc} · ${formatTxDate(tx.date)} · ${tx.cashbackNote}`
            })
          ]),
          el("div", { className: "sb-tx__right" }, [
            el("p", {
              className: `sb-tx__amount sb-tx__amount--${tx.type}`,
              textContent: formatSignedAmount(tx.amount, tx.type, tx.currency)
            }),
            starBtn
          ])
        ]
      );

      fragment.append(el("li", { className: "sb-tx-list__item" }, [article]));
    });

    this.container.append(fragment);
  }
}
