import dayjs from "dayjs";

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (key === "className") {
      node.className = value;
    } else if (key === "dataset" && value && typeof value === "object") {
      Object.entries(value).forEach(([dk, dv]) => {
        node.dataset[dk] = String(dv);
      });
    } else if (key.startsWith("aria-") || key === "role" || key === "type" || key === "href") {
      node.setAttribute(key, String(value));
    } else {
      node[key] = value;
    }
  });

  children.forEach((child) => {
    if (child !== null && child !== undefined) {
      node.append(child);
    }
  });
  return node;
}

export function debounce(fn, delayMs = 300) {
  let timerId = null;
  return (...args) => {
    if (timerId) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, delayMs);
  };
}

export function formatCurrency(amount, currency = "USD") {
  const symbol = currency === "EUR" ? "€" : "$";
  const formatted = Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${symbol}${formatted}`;
}

export function formatSignedAmount(amount, type = "expense", currency = "USD") {
  const sign = type === "income" ? "+" : "-";
  return `${sign}${formatCurrency(Math.abs(Number(amount || 0)), currency)}`;
}

export function formatTxDate(isoDate) {
  const d = dayjs(isoDate);
  if (!d.isValid()) {
    return "Recent";
  }
  return d.format("MMM D, HH:mm");
}

export class ToastManager {
  constructor() {
    this.container = null;
  }

  _ensureContainer() {
    if (!this.container) {
      this.container = el("div", {
        className: "sb-toast-container",
        role: "region",
        "aria-label": "Notifications",
        "aria-live": "polite"
      });
      document.body.append(this.container);
    }
    return this.container;
  }

  show(message, variant = "info", durationMs = 3200) {
    const container = this._ensureContainer();
    const toast = el("div", {
      className: `sb-toast sb-toast--${variant}`,
      textContent: message
    });
    container.append(toast);

    setTimeout(() => {
      toast.remove();
    }, durationMs);
  }
}

export const toast = new ToastManager();
