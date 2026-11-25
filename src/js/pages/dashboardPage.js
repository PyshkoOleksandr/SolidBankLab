import { cardService } from "../api/cardService.js";
import { transactionService } from "../api/transactionService.js";
import { settingsService } from "../api/settingsService.js";
import { Store } from "../core/store.js";
import {
  el,
  formatCurrency,
  formatSignedAmount,
  formatTxDate,
  qs,
  qsa,
  toast
} from "../core/utils.js";

export class DashboardController {
  constructor() {
    this.store = new Store({
      cards: [],
      cashback: null,
      transactions: [],
      activeCardIndex: 0,
      loading: true,
      error: null
    });

    this.cardsContainer = qs("[data-cards-container]");
    this.cardsCountEl = qs("[data-cards-count]");
    this.recentContainer = qs("[data-recent-transactions]");
    this.totalTxCountEl = qs("[data-total-tx-count]");
    this.analyticsSummaryEl = qs("[data-analytics-summary]");
    this.analyticsBarsEl = qs("[data-analytics-bars]");
    this.indicatorEl = qs("[data-cards-indicator]");
    this.switchAltBtn = qs("[data-cards-switch-alt]");
  }

  init() {
    this._bindControls();
    this.store.subscribe((state) => this._render(state));
    this.loadData();
  }

  _bindControls() {
    const prevBtn = qs("[data-cards-prev]");
    const nextBtn = qs("[data-cards-next]");

    if (prevBtn) {
      prevBtn.addEventListener("click", () => this._shiftCard(-1));
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => this._shiftCard(1));
    }
    if (this.switchAltBtn) {
      this.switchAltBtn.addEventListener("click", () => this._shiftCard(1));
    }
  }

  _shiftCard(delta) {
    const { cards, activeCardIndex } = this.store.get();
    if (!cards.length) {
      return;
    }
    const nextIndex = (activeCardIndex + delta + cards.length) % cards.length;
    this.store.set({ activeCardIndex: nextIndex });

    const targetCard = this.cardsContainer?.querySelector(`[data-card-id="${cards[nextIndex].id}"]`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    }
  }

  async loadData({ bypassCache = false } = {}) {
    this.store.set({ loading: true, error: null });
    try {
      const [cards, cashback, transactions, settings] = await Promise.all([
        cardService.getCards({ bypassCache }),
        cardService.getCashback({ bypassCache }),
        transactionService.getAll({ bypassCache }),
        settingsService.getSettings({ bypassCache })
      ]);

      if (settings?.fullName) {
        qsa("[data-client-name]").forEach((node) => {
          node.textContent = settings.fullName;
        });
      }

      this.store.set({
        cards,
        cashback,
        transactions,
        loading: false,
        error: null
      });
    } catch (err) {
      this.store.set({ loading: false, error: err.message });
    }
  }

  async handleWithdrawCashback() {
    const { cards, cashback } = this.store.get();
    if (!cashback || cashback.balance <= 0 || !cards.length) {
      toast.show("Cashback jar is already empty.", "info");
      return;
    }

    const primaryCard = cards[0];
    const withdrawAmount = Number(cashback.balance);
    const prevCards = cards.map((c) => ({ ...c }));
    const prevCashback = { ...cashback };

    // Optimistic UI update
    const updatedBalance = Number((primaryCard.balance + withdrawAmount).toFixed(2));
    const optimisticCards = cards.map((c) =>
      c.id === primaryCard.id ? { ...c, balance: updatedBalance } : c
    );
    const optimisticCashback = { ...cashback, balance: 0 };

    this.store.set({ cards: optimisticCards, cashback: optimisticCashback });

    try {
      await Promise.all([
        cardService.updateCard(primaryCard.id, { balance: updatedBalance }),
        cardService.updateCashback({ balance: 0 }),
        transactionService.create({
          merchant: "Cashback Jar Withdrawal",
          category: "Top Up",
          mcc: "6012",
          type: "income",
          amount: withdrawAmount,
          currency: primaryCard.currency,
          cardId: primaryCard.id,
          cardName: `SolidBank Black •• ${primaryCard.last4}`,
          cashback: 0,
          cashbackNote: "Instant",
          status: "Completed",
          reference: `#SB-${Math.floor(10000 + Math.random() * 89999)}`,
          date: new Date().toISOString(),
          starred: false,
          comment: "Withdrawn from Cashback & Savings Jar"
        })
      ]);

      toast.show(`Withdrew ${formatCurrency(withdrawAmount)} to Black Platinum card.`, "success");
      await this.loadData({ bypassCache: true });
    } catch (err) {
      // Rollback optimistic state on error
      this.store.set({ cards: prevCards, cashback: prevCashback });
      toast.show(`Withdrawal failed — reverted (${err.message})`, "error");
    }
  }

  _render(state) {
    if (state.loading) {
      this._renderLoading();
      return;
    }

    if (state.error) {
      this._renderError(state.error);
      return;
    }

    this._renderCards(state.cards, state.cashback, state.activeCardIndex);
    this._renderRecentTransactions(state.transactions);
    this._renderAnalytics(state.transactions);
  }

  _renderLoading() {
    if (this.recentContainer) {
      this.recentContainer.innerHTML = "";
      for (let i = 0; i < 4; i += 1) {
        this.recentContainer.append(el("li", { className: "sb-skeleton", "aria-hidden": "true" }));
      }
    }
  }

  _renderError(message) {
    if (!this.recentContainer) {
      return;
    }
    this.recentContainer.innerHTML = "";
    const retryBtn = el("button", {
      type: "button",
      className: "sb-btn sb-btn--secondary sb-btn--sm",
      textContent: "Retry"
    });
    retryBtn.addEventListener("click", () => this.loadData({ bypassCache: true }));

    const alertBox = el("li", { className: "sb-alert sb-alert--error", role: "alert" }, [
      el("span", { textContent: message }),
      retryBtn
    ]);
    this.recentContainer.append(alertBox);
  }

  _renderCards(cards, cashback, activeIndex) {
    if (!this.cardsContainer) {
      return;
    }
    if (this.cardsCountEl) {
      this.cardsCountEl.textContent = String(cards.length);
    }

    this.cardsContainer.innerHTML = "";

    cards.forEach((card) => {
      const meshBase = card.variant === "black" ? "card-black-mesh" : "card-white-mesh";
      const picture = el("picture", { className: "sb-bank-card__bg", "aria-hidden": "true" });
      const source = document.createElement("source");
      source.type = "image/webp";
      source.srcset = `./assets/images/${meshBase}-480.webp 480w, ./assets/images/${meshBase}-960.webp 960w`;
      source.sizes = "(max-width: 767px) 328px, 340px";
      const img = el("img", {
        src: `./assets/images/${meshBase}.png`,
        alt: "",
        width: 480,
        height: 280
      });
      picture.append(source, img);

      const badgeText = card.frozen ? `${card.tier} · FROZEN` : card.tier;
      const article = el(
        "article",
        {
          className: `sb-bank-card sb-bank-card--${card.variant}${card.frozen ? " sb-bank-card--frozen" : ""}`,
          dataset: { cardId: card.id }
        },
        [
          picture,
          el("div", { className: "sb-bank-card__top" }, [
            el("span", {
              className: `sb-badge sb-badge--${card.frozen ? "error" : card.badgeVariant}`,
              textContent: badgeText
            }),
            el("span", { className: "sb-bank-card__holder", textContent: card.holder })
          ]),
          el("p", {
            className: "sb-bank-card__balance",
            textContent: formatCurrency(card.balance, card.currency)
          }),
          el("p", {
            className: "sb-bank-card__meta",
            textContent: `${card.maskedNumber} · ${card.network}`
          })
        ]
      );

      this.cardsContainer.append(article);
    });

    if (cashback) {
      const withdrawBtn = el("button", {
        type: "button",
        className: "sb-btn sb-btn--secondary sb-btn--full",
        textContent: cashback.balance > 0 ? "Withdraw to Card →" : "Cashback Withdrawn",
        disabled: cashback.balance <= 0
      });
      withdrawBtn.addEventListener("click", () => this.handleWithdrawCashback());

      const cashbackCard = el("article", { className: "sb-panel sb-cashback-card" }, [
        el("div", { className: "sb-cashback-card__info" }, [
          el("h3", { className: "sb-cashback-card__title", textContent: "Cashback & Savings Jar" }),
          el("p", {
            className: "sb-cashback-card__amount",
            textContent: `+${formatCurrency(cashback.balance, cashback.currency)}`
          }),
          el("p", { className: "sb-cashback-card__rates", textContent: cashback.rates })
        ]),
        withdrawBtn
      ]);

      this.cardsContainer.append(cashbackCard);
    }

    if (this.indicatorEl && cards.length) {
      this.indicatorEl.textContent = `${activeIndex + 1} of ${cards.length} · Swipe cards ↔`;
    }
    if (this.switchAltBtn && cards.length > 1) {
      const other = cards[(activeIndex + 1) % cards.length];
      this.switchAltBtn.textContent = `${other.variant === "white" ? "White" : "Black"} ${formatCurrency(other.balance, other.currency)} →`;
    }
  }

  _renderRecentTransactions(transactions) {
    if (!this.recentContainer) {
      return;
    }
    if (this.totalTxCountEl) {
      this.totalTxCountEl.textContent = String(transactions.length);
    }

    this.recentContainer.innerHTML = "";
    const recent = transactions.slice(0, 4);

    recent.forEach((tx) => {
      const isIncome = tx.type === "income";
      const link = el("a", {
        href: `./transactions.html#/item/${tx.id}`,
        className: `sb-tx sb-tx--${tx.type} sb-tx--clickable`
      }, [
        el("span", {
          className: `sb-tx__icon${isIncome ? " sb-tx__icon--income" : ""}`,
          "aria-hidden": "true",
          textContent: isIncome ? "↙" : "↗"
        }),
        el("div", { className: "sb-tx__info" }, [
          el("h3", { className: "sb-tx__merchant", textContent: tx.merchant }),
          el("p", {
            className: "sb-tx__meta",
            textContent: `${tx.category} · ${formatTxDate(tx.date)} · ${tx.cashbackNote}`
          })
        ]),
        el("p", {
          className: `sb-tx__amount sb-tx__amount--${tx.type}`,
          textContent: formatSignedAmount(tx.amount, tx.type, tx.currency)
        })
      ]);

      this.recentContainer.append(el("li", { className: "sb-tx-list__item" }, [link]));
    });
  }

  _renderAnalytics(transactions) {
    if (!this.analyticsBarsEl) {
      return;
    }

    let totalSpent = 0;
    let totalIncome = 0;
    const byCategory = new Map();

    transactions.forEach((tx) => {
      if (tx.type === "income") {
        totalIncome += Number(tx.amount);
      } else {
        totalSpent += Number(tx.amount);
        byCategory.set(tx.category, (byCategory.get(tx.category) || 0) + Number(tx.amount));
      }
    });

    if (this.analyticsSummaryEl) {
      this.analyticsSummaryEl.textContent = `Spent: -${formatCurrency(totalSpent)} · Income: +${formatCurrency(totalIncome)}`;
    }

    const topCategories = [...byCategory.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const modifiers = ["accent", "success", "muted"];
    this.analyticsBarsEl.innerHTML = "";

    topCategories.forEach(([category, sum], idx) => {
      const pct = totalSpent > 0 ? Math.round((sum / totalSpent) * 100) : 0;
      const progress = el("progress", {
        className: `sb-progress sb-progress--${modifiers[idx] || "muted"}`,
        value: pct,
        max: 100,
        "aria-label": `${category} ${pct} percent`,
        textContent: `${pct}%`
      });

      const item = el("li", { className: "sb-analytics__item" }, [
        el("div", { className: "sb-analytics__row" }, [
          el("span", { className: "sb-analytics__label", textContent: `${category} · ${pct}%` }),
          el("span", { className: "sb-analytics__value", textContent: formatCurrency(sum) })
        ]),
        progress
      ]);

      this.analyticsBarsEl.append(item);
    });
  }
}
