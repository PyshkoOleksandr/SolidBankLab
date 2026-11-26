import { cardService } from "../api/cardService.js";
import { settingsService } from "../api/settingsService.js";
import { themeManager } from "../core/theme.js";
import { formatCurrency, qs, qsa, toast } from "../core/utils.js";

const SETTINGS_STORAGE_KEY = "solidbank_settings_cache";

export class SettingsController {
  constructor() {
    this.settings = {
      fullName: "Oleksandr Pyshko",
      email: "oleksandr.pyshko@solidbank.io",
      dailyLimit: 2500,
      dynamicCvv: true,
      cardFrozen: false,
      theme: "system"
    };

    this.profileForm = qs("[data-profile-form]");
    this.securityForm = qs("[data-security-form]");
    this.nameInput = qs("[data-settings-name]");
    this.emailInput = qs("[data-settings-email]");
    this.limitInput = qs("[data-settings-limit]");
    this.cvvSelect = qs("[data-settings-cvv]");
    this.freezeBtn = qs("[data-freeze-card]");
    this.statusEl = qs("[data-settings-status]");
  }

  init() {
    this._bindEvents();
    this.loadSettings();
  }

  _bindEvents() {
    qsa("[data-theme-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = btn.dataset.themeChoice;
        themeManager.apply(choice);
        this.settings.theme = choice;
        settingsService.updateSettings({ theme: choice }).catch(() => {
          // Local preference still persists in localStorage
        });
        toast.show(`Theme set to ${choice}`, "info");
      });
    });

    if (this.profileForm) {
      this.profileForm.addEventListener("submit", (event) => {
        event.preventDefault();
        this._handleSaveProfile();
      });
    }

    if (this.securityForm) {
      this.securityForm.addEventListener("submit", (event) => {
        event.preventDefault();
        this._handleSaveSecurity();
      });
    }

    if (this.freezeBtn) {
      this.freezeBtn.addEventListener("click", () => this._handleToggleFreeze());
    }
  }

  async loadSettings() {
    try {
      const data = await settingsService.getSettings({ bypassCache: true });
      this.settings = { ...this.settings, ...data };
      this._persistLocal(this.settings);
      this._renderFields();
    } catch (err) {
      this._restoreLocal();
      this._renderFields();
      this._setStatus(`Offline mode — ${err.message}`, "error");
    }
  }

  _persistLocal(settings) {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }

  _restoreLocal() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        this.settings = { ...this.settings, ...JSON.parse(raw) };
      }
    } catch {
      // Ignore malformed cache
    }
  }

  _renderFields() {
    if (this.nameInput) {
      this.nameInput.value = this.settings.fullName || "";
    }
    if (this.emailInput) {
      this.emailInput.value = this.settings.email || "";
    }
    if (this.limitInput) {
      this.limitInput.value = String(this.settings.dailyLimit || 2500);
    }
    if (this.cvvSelect) {
      this.cvvSelect.value = String(Boolean(this.settings.dynamicCvv));
    }

    qsa("[data-client-name]").forEach((node) => {
      node.textContent = this.settings.fullName;
    });

    this._renderFreezeButton(Boolean(this.settings.cardFrozen));
  }

  _renderFreezeButton(frozen) {
    if (!this.freezeBtn) {
      return;
    }
    this.freezeBtn.textContent = frozen ? "Unfreeze Card" : "Freeze Card";
    this.freezeBtn.setAttribute("aria-pressed", String(frozen));
    this.freezeBtn.classList.toggle("sb-btn--danger", frozen);
    this.freezeBtn.classList.toggle("sb-btn--secondary", !frozen);
  }

  _setFieldError(name, input, msg) {
    const errEl = qs(`[data-error-for="${name}"]`);
    if (errEl) {
      errEl.textContent = msg;
    }
    if (input) {
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }

  _setStatus(message, type = "") {
    if (!this.statusEl) {
      return;
    }
    this.statusEl.textContent = message;
    this.statusEl.className = `sb-form__status${type ? ` sb-form__status--${type}` : ""}`;
  }

  async _handleSaveProfile() {
    const fullName = this.nameInput?.value.trim() || "";
    const email = this.emailInput?.value.trim() || "";
    let valid = true;

    if (fullName.length < 2) {
      this._setFieldError("fullName", this.nameInput, "Full name must be at least 2 characters.");
      valid = false;
    } else {
      this._setFieldError("fullName", this.nameInput, "");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this._setFieldError("email", this.emailInput, "Enter a valid email address.");
      valid = false;
    } else {
      this._setFieldError("email", this.emailInput, "");
    }

    if (!valid) {
      return;
    }

    try {
      const updated = await settingsService.updateSettings({ fullName, email });
      this.settings = { ...this.settings, ...updated };
      this._persistLocal(this.settings);
      this._renderFields();
      toast.show("Personal details saved.", "success");
    } catch (err) {
      toast.show(`Could not save profile: ${err.message}`, "error");
    }
  }

  async _handleSaveSecurity() {
    const dailyLimit = Number(this.limitInput?.value);
    const dynamicCvv = this.cvvSelect?.value === "true";

    if (!Number.isFinite(dailyLimit) || dailyLimit < 100 || dailyLimit > 25000) {
      this._setFieldError(
        "dailyLimit",
        this.limitInput,
        "Daily limit must be between $100 and $25,000."
      );
      return;
    }

    this._setFieldError("dailyLimit", this.limitInput, "");
    this._setStatus("Saving security settings...", "");

    try {
      const updated = await settingsService.updateSettings({ dailyLimit, dynamicCvv });
      this.settings = { ...this.settings, ...updated };
      this._persistLocal(this.settings);
      this._setStatus(
        `Saved: daily limit ${formatCurrency(dailyLimit)} / day · Dynamic CVV ${dynamicCvv ? "Active" : "Standard"}.`,
        "success"
      );
      toast.show("Card security settings updated.", "success");
    } catch (err) {
      this._setStatus(err.message, "error");
      toast.show(`Save failed: ${err.message}`, "error");
    }
  }

  /**
   * Optimistic UI freeze/unfreeze with rollback on network error.
   */
  async _handleToggleFreeze() {
    const prevFrozen = Boolean(this.settings.cardFrozen);
    const nextFrozen = !prevFrozen;

    this.settings.cardFrozen = nextFrozen;
    this._renderFreezeButton(nextFrozen);

    try {
      await Promise.all([
        settingsService.updateSettings({ cardFrozen: nextFrozen }),
        cardService.updateCard(1, { frozen: nextFrozen })
      ]);
      this._persistLocal(this.settings);
      const msg = nextFrozen
        ? "SolidBank Black card frozen. Outgoing transfers are blocked."
        : "SolidBank Black card unfrozen and active.";
      this._setStatus(msg, nextFrozen ? "error" : "success");
      toast.show(msg, nextFrozen ? "info" : "success");
    } catch (err) {
      // Rollback on failure
      this.settings.cardFrozen = prevFrozen;
      this._renderFreezeButton(prevFrozen);
      this._setStatus(`Freeze action failed — reverted (${err.message})`, "error");
      toast.show("Could not update card lock — reverted.", "error");
    }
  }
}
