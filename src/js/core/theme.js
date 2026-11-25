import { qsa } from "./utils.js";

const THEME_STORAGE_KEY = "solidbank_theme";

export class ThemeManager {
  constructor() {
    this.mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    this.preference = this._readSavedPreference();
  }

  _readSavedPreference() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        return saved;
      }
    } catch {
      // Fallback to system
    }
    return "system";
  }

  getResolvedTheme() {
    if (this.preference === "system") {
      return this.mediaQuery.matches ? "dark" : "light";
    }
    return this.preference;
  }

  apply(preference = this.preference) {
    this.preference = preference;
    const root = document.documentElement;

    if (preference === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", preference);
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Ignore storage errors
    }

    this._syncControls();
  }

  toggle() {
    const next = this.getResolvedTheme() === "dark" ? "light" : "dark";
    this.apply(next);
    return next;
  }

  _syncControls() {
    const resolved = this.getResolvedTheme();
    const nextLabel = resolved === "dark" ? "Light" : "Dark";
    const nextIcon = resolved === "dark" ? "☀" : "☾";

    qsa("[data-theme-toggle]").forEach((btn) => {
      const label = btn.querySelector(".sb-theme-label");
      const icon = btn.querySelector(".sb-theme-icon");
      if (label) {
        label.textContent = nextLabel;
      }
      if (icon) {
        icon.textContent = nextIcon;
      }
      btn.setAttribute("aria-label", `Switch to ${nextLabel.toLowerCase()} theme`);
    });

    qsa("[data-theme-choice]").forEach((btn) => {
      const active = btn.dataset.themeChoice === this.preference;
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  init() {
    this.apply(this.preference);

    qsa("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => this.toggle());
    });

    this.mediaQuery.addEventListener("change", () => {
      if (this.preference === "system") {
        this._syncControls();
      }
    });
  }
}

export const themeManager = new ThemeManager();
