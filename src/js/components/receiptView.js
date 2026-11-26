import { formatCurrency, formatSignedAmount, formatTxDate, qs } from "../core/utils.js";

/**
 * Class-based Transaction Receipt inspector bound to #/item/:id route.
 */
export class ReceiptView {
  constructor(root, { onToggleStar } = {}) {
    this.root = root;
    this.onToggleStar = onToggleStar;
    this.currentTx = null;

    this.amountEl = root ? qs("[data-receipt-amount]", root) : null;
    this.merchantEl = root ? qs("[data-receipt-merchant]", root) : null;
    this.categoryEl = root ? qs("[data-receipt-category]", root) : null;
    this.cardEl = root ? qs("[data-receipt-card]", root) : null;
    this.cashbackEl = root ? qs("[data-receipt-cashback]", root) : null;
    this.statusEl = root ? qs("[data-receipt-status]", root) : null;
    this.repeatLink = root ? qs("[data-receipt-repeat]", root) : null;
    this.printBtn = root ? qs("[data-receipt-print]", root) : null;
    this.starBtn = root ? qs("[data-receipt-star]", root) : null;

    this._bindEvents();
  }

  _bindEvents() {
    if (this.printBtn) {
      this.printBtn.addEventListener("click", () => window.print());
    }

    if (this.starBtn) {
      this.starBtn.addEventListener("click", () => {
        if (this.currentTx && this.onToggleStar) {
          this.onToggleStar(this.currentTx.id);
        }
      });
    }
  }

  render(tx) {
    this.currentTx = tx || null;
    if (!this.root || !tx) {
      return;
    }

    if (this.amountEl) {
      this.amountEl.textContent = formatSignedAmount(tx.amount, tx.type, tx.currency);
      this.amountEl.className = `sb-receipt__amount sb-receipt__amount--${tx.type}`;
    }

    if (this.merchantEl) {
      this.merchantEl.textContent = tx.merchant;
    }

    if (this.categoryEl) {
      this.categoryEl.textContent = `${tx.category} · MCC ${tx.mcc}`;
    }

    if (this.cardEl) {
      this.cardEl.textContent = tx.cardName;
    }

    if (this.cashbackEl) {
      this.cashbackEl.textContent = tx.cashback > 0
        ? `+${formatCurrency(tx.cashback, tx.currency)}`
        : tx.cashbackNote || "$0.00";
    }

    if (this.statusEl) {
      this.statusEl.textContent = `${tx.status} · ${tx.reference} · ${formatTxDate(tx.date)}`;
    }

    if (this.starBtn) {
      const starred = Boolean(tx.starred);
      this.starBtn.textContent = starred ? "★" : "☆";
      this.starBtn.setAttribute("aria-pressed", String(starred));
      this.starBtn.setAttribute(
        "aria-label",
        starred ? `Remove ${tx.merchant} from starred` : `Star ${tx.merchant}`
      );
    }

    if (this.repeatLink) {
      const params = new URLSearchParams({
        recipient: tx.merchant,
        amount: String(tx.amount),
        comment: tx.comment || `Repeat payment: ${tx.merchant}`
      });
      this.repeatLink.setAttribute("href", `./transfers.html?${params.toString()}`);
    }
  }
}
