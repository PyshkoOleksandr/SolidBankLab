import { cardService } from "../api/cardService.js";
import { settingsService } from "../api/settingsService.js";
import { transactionService } from "../api/transactionService.js";
import { el, formatCurrency, qs, toast } from "../core/utils.js";

const TEMPLATES_KEY = "solidbank_transfer_templates";
const DRAFT_KEY = "solidbank_transfer_draft";
const ACCOUNT_REGEX = /^(\d{4}\s?\d{4}\s?\d{4}\s?\d{4}|UA\d{27})$/i;

export class TransferController {
  constructor() {
    this.cards = [];
    this.settings = { dailyLimit: 2500, cardFrozen: false };
    this.submitting = false;

    this.form = qs("[data-transfer-form]");
    this.cardSelect = qs("[data-source-card]");
    this.accountInput = qs("[data-recipient-input]");
    this.nameInput = qs("[data-recipient-name]");
    this.amountInput = qs("[data-amount-input]");
    this.commentInput = qs("[data-comment-input]");
    this.amountHintEl = qs("[data-amount-hint]");
    this.currentLimitEl = qs("[data-current-limit]");
    this.statusEl = qs("[data-transfer-status]");
    this.submitBtn = qs("[data-transfer-submit]");
    this.submitLabelEl = qs("[data-submit-label]");
    this.saveTemplateBtn = qs("[data-save-template]");
    this.recipientsListEl = qs("[data-recipients-list]");
    this.templatesListEl = qs("[data-templates-list]");
  }

  init() {
    this._bindEvents();
    this._restoreDraftOrQuery();
    this._renderTemplates();
    this.loadInitialData();
  }

  _bindEvents() {
    if (this.form) {
      this.form.addEventListener("submit", (event) => {
        event.preventDefault();
        this._handleSubmit();
      });

      this.form.addEventListener("input", () => {
        this._updateSubmitLabel();
        this._saveDraft();
      });
    }

    if (this.accountInput) {
      this.accountInput.addEventListener("blur", () => this._validateField("recipientAccount"));
    }
    if (this.nameInput) {
      this.nameInput.addEventListener("blur", () => this._validateField("recipientName"));
    }
    if (this.amountInput) {
      this.amountInput.addEventListener("input", () => this._validateField("amount"));
    }

    if (this.saveTemplateBtn) {
      this.saveTemplateBtn.addEventListener("click", () => this._handleSaveTemplate());
    }

    if (this.recipientsListEl) {
      this.recipientsListEl.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-recipient-pick]");
        if (!btn) {
          return;
        }
        this._applyRecipient(btn.dataset.account, btn.dataset.name, "");
      });
    }

    if (this.templatesListEl) {
      this.templatesListEl.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-template-index]");
        if (!btn) {
          return;
        }
        const templates = this._readTemplates();
        const tpl = templates[Number(btn.dataset.templateIndex)];
        if (tpl) {
          this._applyRecipient(tpl.account, tpl.name, tpl.amount, tpl.comment);
          toast.show(`Loaded template "${tpl.name}"`, "info");
        }
      });
    }
  }

  async loadInitialData() {
    try {
      const [cards, recipients, settings] = await Promise.all([
        cardService.getCards({ bypassCache: true }),
        settingsService.getRecipients(),
        settingsService.getSettings({ bypassCache: true })
      ]);

      this.cards = cards;
      this.settings = settings || this.settings;
      this._renderCardOptions();
      this._renderRecipients(recipients);
      this._renderLimitInfo();
    } catch (err) {
      this._setStatus(err.message, "error");
    }
  }

  _renderCardOptions() {
    if (!this.cardSelect || !this.cards.length) {
      return;
    }
    const prevValue = this.cardSelect.value;
    this.cardSelect.innerHTML = "";

    this.cards.forEach((card) => {
      const frozenTag = card.frozen ? " [FROZEN]" : "";
      const option = el("option", {
        value: String(card.id),
        textContent: `SolidBank ${card.tierLabel.split(" ")[0]} •• ${card.last4} — ${formatCurrency(card.balance, card.currency)}${frozenTag}`
      });
      this.cardSelect.append(option);
    });

    if (prevValue && this.cards.some((c) => String(c.id) === prevValue)) {
      this.cardSelect.value = prevValue;
    }
  }

  _renderRecipients(recipients) {
    if (!this.recipientsListEl || !recipients?.length) {
      return;
    }
    this.recipientsListEl.innerHTML = "";
    recipients.forEach((rec) => {
      const btn = el("button", {
        type: "button",
        className: "sb-recipient-btn",
        dataset: {
          recipientPick: "true",
          account: rec.account,
          name: rec.name
        },
        textContent: rec.label
      });
      this.recipientsListEl.append(el("li", { className: "sb-recipients-list__item" }, [btn]));
    });
  }

  _renderLimitInfo() {
    const limit = Number(this.settings.dailyLimit || 2500);
    if (this.amountInput) {
      this.amountInput.max = String(limit);
    }
    if (this.currentLimitEl) {
      this.currentLimitEl.textContent = `${formatCurrency(limit)} / day`;
    }
    if (this.amountHintEl) {
      this.amountHintEl.textContent = `Fee: $0.00 · Daily internet limit: ${formatCurrency(limit)}`;
    }
  }

  _applyRecipient(account, name, amount = "", comment = "") {
    if (this.accountInput && account) {
      this.accountInput.value = account;
    }
    if (this.nameInput && name) {
      this.nameInput.value = name;
    }
    if (this.amountInput && amount) {
      this.amountInput.value = String(amount);
    }
    if (this.commentInput && comment) {
      this.commentInput.value = comment;
    }
    this._clearFieldError("recipientAccount");
    this._clearFieldError("recipientName");
    this._updateSubmitLabel();
    this._saveDraft();
  }

  _restoreDraftOrQuery() {
    const params = new URLSearchParams(window.location.search);
    if (params.has("recipient") || params.has("amount")) {
      if (this.nameInput && params.get("recipient")) {
        this.nameInput.value = params.get("recipient");
      }
      if (this.amountInput && params.get("amount")) {
        this.amountInput.value = params.get("amount");
      }
      if (this.commentInput && params.get("comment")) {
        this.commentInput.value = params.get("comment");
      }
      this._updateSubmitLabel();
      return;
    }

    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) {
        return;
      }
      const draft = JSON.parse(raw);
      if (this.accountInput && draft.account) {
        this.accountInput.value = draft.account;
      }
      if (this.nameInput && draft.name) {
        this.nameInput.value = draft.name;
      }
      if (this.amountInput && draft.amount) {
        this.amountInput.value = draft.amount;
      }
      if (this.commentInput && draft.comment) {
        this.commentInput.value = draft.comment;
      }
      this._updateSubmitLabel();
    } catch {
      // Ignore invalid draft JSON
    }
  }

  _saveDraft() {
    try {
      const draft = {
        account: this.accountInput?.value || "",
        name: this.nameInput?.value || "",
        amount: this.amountInput?.value || "",
        comment: this.commentInput?.value || ""
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }

  _readTemplates() {
    try {
      const raw = localStorage.getItem(TEMPLATES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  _handleSaveTemplate() {
    const account = this.accountInput?.value.trim() || "";
    const name = this.nameInput?.value.trim() || "";
    const amount = this.amountInput?.value.trim() || "";
    const comment = this.commentInput?.value.trim() || "";

    if (!account || !name) {
      this._validateField("recipientAccount");
      this._validateField("recipientName");
      toast.show("Enter recipient card/IBAN and name to save a template.", "error");
      return;
    }

    const templates = this._readTemplates();
    templates.unshift({ account, name, amount, comment });
    const trimmed = templates.slice(0, 5);

    try {
      localStorage.setItem(TEMPLATES_KEY, JSON.stringify(trimmed));
      this._renderTemplates();
      toast.show(`Saved template for ${name}`, "success");
    } catch {
      toast.show("Could not save template to localStorage.", "error");
    }
  }

  _renderTemplates() {
    if (!this.templatesListEl) {
      return;
    }
    const templates = this._readTemplates();
    this.templatesListEl.innerHTML = "";

    if (!templates.length) {
      this.templatesListEl.append(
        el("li", { className: "sb-recipients-list__empty", textContent: "No saved templates yet." })
      );
      return;
    }

    templates.forEach((tpl, index) => {
      const amountSuffix = tpl.amount ? ` · ${formatCurrency(tpl.amount)}` : "";
      const btn = el("button", {
        type: "button",
        className: "sb-recipient-btn",
        dataset: { templateIndex: index },
        textContent: `${tpl.name}${amountSuffix}`
      });
      this.templatesListEl.append(el("li", { className: "sb-recipients-list__item" }, [btn]));
    });
  }

  _updateSubmitLabel() {
    if (!this.submitLabelEl) {
      return;
    }
    const val = Number(this.amountInput?.value);
    if (Number.isFinite(val) && val > 0) {
      this.submitLabelEl.textContent = `Send ${formatCurrency(val)} Now`;
    } else {
      this.submitLabelEl.textContent = "Send Now";
    }
  }

  _getSelectedCard() {
    const id = Number(this.cardSelect?.value || 1);
    return this.cards.find((c) => Number(c.id) === id) || this.cards[0] || null;
  }

  _setFieldError(fieldName, inputEl, message) {
    const errEl = qs(`[data-error-for="${fieldName}"]`);
    if (errEl) {
      errEl.textContent = message;
    }
    if (inputEl) {
      inputEl.setAttribute("aria-invalid", message ? "true" : "false");
    }
  }

  _clearFieldError(fieldName) {
    const errEl = qs(`[data-error-for="${fieldName}"]`);
    if (errEl) {
      errEl.textContent = "";
    }
  }

  _validateField(fieldName) {
    if (fieldName === "recipientAccount") {
      const raw = this.accountInput?.value.trim() || "";
      if (!raw) {
        this._setFieldError(fieldName, this.accountInput, "Recipient card number or IBAN is required.");
        return false;
      }
      if (!ACCOUNT_REGEX.test(raw)) {
        this._setFieldError(fieldName, this.accountInput, "Enter a valid 16-digit card number or UA IBAN.");
        return false;
      }
      this._setFieldError(fieldName, this.accountInput, "");
      return true;
    }

    if (fieldName === "recipientName") {
      const raw = this.nameInput?.value.trim() || "";
      if (raw.length < 2) {
        this._setFieldError(fieldName, this.nameInput, "Recipient name must be at least 2 characters.");
        return false;
      }
      this._setFieldError(fieldName, this.nameInput, "");
      return true;
    }

    if (fieldName === "amount") {
      const amount = Number(this.amountInput?.value);
      const limit = Number(this.settings.dailyLimit || 2500);
      const card = this._getSelectedCard();

      if (!Number.isFinite(amount) || amount < 1) {
        this._setFieldError(fieldName, this.amountInput, "Minimum transfer amount is $1.00.");
        return false;
      }
      if (amount > limit) {
        this._setFieldError(
          fieldName,
          this.amountInput,
          `Error: Exceeds ${formatCurrency(limit)} daily internet limit.`
        );
        return false;
      }
      if (card && amount > card.balance) {
        this._setFieldError(
          fieldName,
          this.amountInput,
          `Insufficient funds. Available balance: ${formatCurrency(card.balance, card.currency)}.`
        );
        return false;
      }
      this._setFieldError(fieldName, this.amountInput, "");
      return true;
    }

    return true;
  }

  _setStatus(message, type = "") {
    if (!this.statusEl) {
      return;
    }
    this.statusEl.textContent = message;
    this.statusEl.className = `sb-form__status${type ? ` sb-form__status--${type}` : ""}`;
  }

  async _handleSubmit() {
    if (this.submitting) {
      return;
    }

    const validAccount = this._validateField("recipientAccount");
    const validName = this._validateField("recipientName");
    const validAmount = this._validateField("amount");

    if (!validAccount || !validName || !validAmount) {
      this._setStatus("Please correct highlighted transfer fields.", "error");
      return;
    }

    const card = this._getSelectedCard();
    if (!card) {
      this._setStatus("Source card is unavailable. Start json-server and reload.", "error");
      return;
    }

    if (card.frozen || this.settings.cardFrozen) {
      this._setStatus("Cannot send transfer while your card is frozen. Unfreeze it in Settings.", "error");
      return;
    }

    const amount = Number(this.amountInput.value);
    const recipientName = this.nameInput.value.trim();
    const comment = this.commentInput?.value.trim() || "SolidBank P2P Transfer";
    const newBalance = Number((card.balance - amount).toFixed(2));
    const reference = `#SB-${Math.floor(10000 + Math.random() * 89999)}`;

    this.submitting = true;
    if (this.submitBtn) {
      this.submitBtn.disabled = true;
    }
    this._setStatus("Processing instant transfer...", "");

    try {
      const createdTx = await transactionService.create({
        merchant: `${recipientName} · SolidBank`,
        category: "Transfer",
        mcc: "4829",
        type: "expense",
        amount,
        currency: card.currency,
        cardId: card.id,
        cardName: `SolidBank ${card.tierLabel.split(" ")[0]} •• ${card.last4}`,
        cashback: 0,
        cashbackNote: "0% Fee",
        status: "Completed",
        reference,
        date: new Date().toISOString(),
        starred: false,
        comment
      });

      await cardService.updateCard(card.id, { balance: newBalance });
      card.balance = newBalance;
      this._renderCardOptions();

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore storage error
      }

      this.form.reset();
      this._renderCardOptions();
      this._updateSubmitLabel();
      this._setStatus(`Transfer ${reference} completed (${formatCurrency(amount, card.currency)}).`, "success");
      toast.show(`Sent ${formatCurrency(amount, card.currency)} to ${recipientName} (${createdTx.reference})`, "success");
    } catch (err) {
      this._setStatus(err.message, "error");
      toast.show(`Transfer failed: ${err.message}`, "error");
    } finally {
      this.submitting = false;
      if (this.submitBtn) {
        this.submitBtn.disabled = false;
      }
    }
  }
}
