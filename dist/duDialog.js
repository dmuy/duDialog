/*!Don't remove this!
 * duDialog v2.0.0 plugin
 * https://dmuy.github.io/duDialog/
 *
 * Author: Dionlee Uy
 * Email: dionleeuy@gmail.com
 */
(function (global, factory) {
    typeof exports === 'object' && typeof module !== 'undefined' ? module.exports = factory() :
    typeof define === 'function' && define.amd ? define(factory) :
    (global = typeof globalThis !== 'undefined' ? globalThis : global || self, global.duDialog = factory());
})(this, (function () { 'use strict';

    const BUTTONS = Object.freeze({
      /** No buttons */
      NONE: 0,
      /** OK button only */
      DEFAULT: 1,
      /** OK and Cancel buttons */
      OK_CANCEL: 2,
      /** Yes, No and Cancel buttons */
      YES_NO_CANCEL: 3
    });
    const DEFAULTS = Object.freeze({
      id: null,
      init: false,
      dark: false,
      theme: "blue",
      buttons: BUTTONS.DEFAULT,
      hideOnAction: false,
      optOutCb: false,
      optOutText: "Don't show again",
      okText: "OK",
      yesText: "Yes",
      noText: "No",
      cancelText: "Cancel",
      selection: false,
      confirmSelect: false,
      multiple: false,
      minSelect: 1,
      maxSelect: null,
      allowSearch: false,
      searchPlaceholder: "Search",
      selectedValue: null,
      valueField: "value",
      textField: "item",
      callbacks: null
    });
    const HIDE_DURATION = 200;

    function createElem(tag, attributes, text) {
      const el = document.createElement(tag);
      if (attributes) setAttributes(el, attributes);
      if (text !== void 0) el.textContent = String(text);
      return el;
    }
    function setAttributes(el, attrs) {
      Object.keys(attrs).forEach((name) => {
        const value = attrs[name];
        if (value === null || value === void 0 || value === false) el.removeAttribute(name);
        else el.setAttribute(name, value === true ? "" : String(value));
      });
    }
    function createButton(className, text) {
      const button = createElem("button", { type: "button", class: className });
      button.appendChild(createElem("span", { class: "dlg-action-label" }, text));
      return button;
    }
    function isPlainObject(value) {
      return Object.prototype.toString.call(value) === "[object Object]";
    }
    function mergeOptions(...sources) {
      const result = {};
      sources.forEach((source) => {
        if (!source) return;
        Object.keys(source).forEach((key) => {
          const value = source[key];
          if (value === void 0) return;
          if (isPlainObject(value)) {
            result[key] = mergeOptions(isPlainObject(result[key]) ? result[key] : {}, value);
          } else result[key] = Array.isArray(value) ? value.slice() : value;
        });
      });
      return result;
    }
    function sameValue(a, b) {
      return a === b || a !== null && a !== void 0 && b !== null && b !== void 0 && String(a) === String(b);
    }
    function includesValue(values, value) {
      return Array.isArray(values) && values.some((v) => sameValue(v, value));
    }

    var __defProp = Object.defineProperty;
    var __defProps = Object.defineProperties;
    var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
    var __getOwnPropSymbols = Object.getOwnPropertySymbols;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __propIsEnum = Object.prototype.propertyIsEnumerable;
    var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
    var __spreadValues = (a, b) => {
      for (var prop in b || (b = {}))
        if (__hasOwnProp.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      if (__getOwnPropSymbols)
        for (var prop of __getOwnPropSymbols(b)) {
          if (__propIsEnum.call(b, prop))
            __defNormalProp(a, prop, b[prop]);
        }
      return a;
    };
    var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
    var __objRest = (source, exclude) => {
      var target = {};
      for (var prop in source)
        if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
          target[prop] = source[prop];
      if (source != null && __getOwnPropSymbols)
        for (var prop of __getOwnPropSymbols(source)) {
          if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
            target[prop] = source[prop];
        }
      return target;
    };
    const SEARCH_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M9.5 3a6.5 6.5 0 0 1 5.18 10.43l5.45 5.45-1.25 1.25-5.45-5.45A6.5 6.5 0 1 1 9.5 3Zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z"/></svg>';
    const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';
    let uid = 0;
    let globalOptions = {};
    function setDefaults(options) {
      globalOptions = mergeOptions(options);
    }
    function isGroup(item) {
      return isPlainObject(item) && typeof item.group === "string" && Array.isArray(item.items);
    }
    function resolveButtons(buttons) {
      if (typeof buttons === "string" && Object.prototype.hasOwnProperty.call(BUTTONS, buttons)) return BUTTONS[buttons];
      if (typeof buttons === "number" && [0, 1, 2, 3].indexOf(buttons) >= 0) return buttons;
      throw new Error(`Unknown buttons option: ${String(buttons)}`);
    }
    class Dialog {
      /**
       * @param title Title, or `null` for none
       * @param content Message (HTML), or the items of a selection dialog
       * @param options Dialog options
       */
      constructor(title, content, options) {
        /** Root element (scrim); created when the dialog is first shown with `init: true` */
        this.dialog = null;
        /** State of the "Don't show again" checkbox */
        this.optOut = false;
        /** Loading state, set by `setLoading()` */
        this.loadingState = false;
        /** Whether the Cancel button stays enabled while loading */
        this.loadingCancellable = false;
        this.items = /* @__PURE__ */ new Map();
        this.wrapper = null;
        this.body = null;
        this.footer = null;
        this.hideTimer = null;
        this.pulseTimer = null;
        this.returnFocus = null;
        this.darkQuery = null;
        this.onSchemeChange = () => this.applyDark();
        const _a = mergeOptions(DEFAULTS, globalOptions, options), { buttons } = _a, rest = __objRest(_a, ["buttons"]);
        this.config = __spreadProps(__spreadValues({}, rest), { buttons: resolveButtons(buttons) });
        if (title === void 0 || typeof title !== "string" && title !== null)
          throw new Error("Dialog title is missing or incorrect format.");
        if (this.config.selection ? !Array.isArray(content) : typeof content !== "string")
          throw new Error("Dialog message is missing or incorrect format.");
        this.type = this.config.selection ? this.config.multiple || this.config.confirmSelect ? BUTTONS.OK_CANCEL : BUTTONS.NONE : this.config.buttons;
        this.title = title;
        this.content = content;
        this.uid = `dlg-${++uid}`;
        if (!this.config.init) this.show();
      }
      /** Whether the dialog is shown */
      get isOpen() {
        return !!this.dialog && this.dialog.isConnected && this.dialog.classList.contains("dlg--open");
      }
      /**
       * Sets the loading state: shows a progress indicator and disables the action buttons
       * @param loading Loading state
       * @param cancellable Keep the Cancel button enabled
       */
      setLoading(loading, cancellable = false) {
        this.loadingState = loading;
        this.loadingCancellable = loading && cancellable;
        this.applyLoading();
      }
      /** Shows the dialog */
      show() {
        if (this.isOpen) return;
        if (this.hideTimer) this.finishHide();
        if (!this.dialog || this.config.init) this.build();
        const dialog = this.dialog, active = document.activeElement;
        this.returnFocus = active && !dialog.contains(active) ? active : null;
        this.watchScheme(true);
        this.applyDark();
        document.body.appendChild(dialog);
        void dialog.offsetWidth;
        dialog.classList.remove("dlg--closing");
        dialog.classList.add("dlg--open");
        this.scrollToSelected();
        this.updateDividers();
        this.focusInitial();
      }
      /** Hides the dialog */
      hide() {
        const dialog = this.dialog;
        if (!dialog || !dialog.isConnected || this.hideTimer) return;
        this.setLoading(false);
        this.watchScheme(false);
        dialog.classList.remove("dlg--open");
        dialog.classList.add("dlg--closing");
        this.hideTimer = setTimeout(() => this.finishHide(), HIDE_DURATION);
        const target = this.returnFocus;
        this.returnFocus = null;
        if (target instanceof HTMLElement && target.isConnected) target.focus();
      }
      finishHide() {
        if (this.hideTimer) clearTimeout(this.hideTimer);
        this.hideTimer = null;
        if (this.dialog) {
          this.dialog.classList.remove("dlg--closing");
          this.dialog.remove();
        }
      }
      /* ---------- building ---------- */
      build() {
        const config = this.config, title = this.title, dialog = createElem("div", {
          class: "du-dialog",
          id: config.id,
          "data-theme": config.theme
        }), wrapper = createElem("div", {
          class: "dlg-wrapper",
          role: this.type === BUTTONS.NONE || config.selection ? "dialog" : "alertdialog",
          "aria-modal": "true",
          "aria-labelledby": title ? `${this.uid}-title` : null,
          "aria-describedby": config.selection ? null : `${this.uid}-content`,
          tabindex: -1
        }), body = createElem("div", { class: "dlg-content", id: `${this.uid}-content` });
        if (this.dialog) this.dialog.remove();
        this.items.clear();
        this.dialog = dialog;
        this.wrapper = wrapper;
        this.body = body;
        this.footer = null;
        if (config.selection) dialog.classList.add("dlg--selection");
        if (config.multiple) dialog.classList.add("dlg--multiple");
        if (!title) dialog.classList.add("dlg--no-title");
        dialog.appendChild(wrapper);
        wrapper.appendChild(this.buildLoader());
        if (title || config.selection && config.allowSearch) {
          const header = createElem("div", { class: "dlg-header" });
          if (title) header.appendChild(createElem("h2", { class: "dlg-title", id: `${this.uid}-title` }, title));
          if (config.selection && config.allowSearch) header.appendChild(this.buildSearch());
          wrapper.appendChild(header);
        } else dialog.classList.add("dlg--no-header");
        if (config.selection) {
          setRole(body, config.multiple ? "group" : "radiogroup", title ? `${this.uid}-title` : null);
          this.content.forEach((item) => this.addItem(item));
          if (config.multiple && config.maxSelect) this.enforceMax(false);
        } else body.innerHTML = this.content;
        wrapper.appendChild(body);
        if (this.type !== BUTTONS.NONE) wrapper.appendChild(this.buildFooter());
        body.addEventListener("scroll", () => this.updateDividers(), { passive: true });
        dialog.addEventListener("click", (e) => this.onClick(e));
        dialog.addEventListener("change", (e) => this.onChange(e));
        dialog.addEventListener("input", (e) => this.onInput(e));
        dialog.addEventListener("keydown", (e) => this.onKeydown(e));
        this.applyLoading();
      }
      buildLoader() {
        const loader = createElem("div", { class: "dlg-loader", role: "progressbar", "aria-hidden": "true" }), track = createElem("div", { class: "loader-wrapper" });
        track.appendChild(createElem("div", { class: "loading-buffer" }));
        track.appendChild(createElem("div", { class: "loading-indicator" }));
        loader.appendChild(track);
        return loader;
      }
      buildSearch() {
        const field = createElem("div", { class: "dlg-search-field" }), icon = createElem("span", { class: "dlg-search-icon" });
        icon.innerHTML = SEARCH_ICON;
        field.appendChild(icon);
        field.appendChild(createElem("input", {
          class: "dlg-search",
          type: "search",
          placeholder: this.config.searchPlaceholder,
          "aria-label": this.config.searchPlaceholder,
          "aria-controls": `${this.uid}-content`,
          autocomplete: "off",
          spellcheck: "false"
        }));
        return field;
      }
      buildFooter() {
        const config = this.config, footer = createElem("div", { class: "dlg-actions" });
        this.footer = footer;
        if (config.optOutCb) {
          const id = `${this.uid}-opt-out`, group = createElem("div", { class: "opt-out-grp" }), checkbox = createElem("input", { id, class: "opt-out-cb", type: "checkbox" });
          checkbox.checked = this.optOut;
          group.appendChild(checkbox);
          group.appendChild(createElem("label", { for: id }, config.optOutText));
          footer.appendChild(group);
        }
        const buttons = [];
        if (this.type === BUTTONS.OK_CANCEL || this.type === BUTTONS.YES_NO_CANCEL)
          buttons.push(createButton("dlg-action cancel-action", config.cancelText));
        if (this.type === BUTTONS.YES_NO_CANCEL) {
          buttons.push(createButton("dlg-action no-action", config.noText));
          buttons.push(createButton("dlg-action yes-action", config.yesText));
        } else buttons.push(createButton("dlg-action ok-action", config.okText));
        buttons.forEach((b) => footer.appendChild(b));
        return footer;
      }
      addItem(item) {
        const body = this.body;
        if (isGroup(item)) {
          body.appendChild(createElem("div", { class: "dlg-select-item select--group", role: "presentation" }, item.group));
          item.items.forEach((i) => this.addItem(i));
          return;
        }
        const config = this.config, id = `${this.uid}-item-${this.items.size}`, value = this.valueOf(item), row = createElem("div", { class: "dlg-select-item" }), input = createElem("input", {
          class: config.multiple ? "dlg-select-checkbox" : "dlg-select-radio",
          id,
          name: `${this.uid}-selection`,
          type: config.multiple ? "checkbox" : "radio",
          value: value === null || value === void 0 ? "" : String(value)
        }), label = createElem("label", { class: "dlg-select-lbl", for: id }), render = config.callbacks && config.callbacks.itemRender;
        input.checked = config.multiple ? includesValue(config.selectedValue, value) : sameValue(config.selectedValue, value);
        if (render) label.innerHTML = render.call(this, item);
        else label.appendChild(createElem("span", { class: "select-item" }, this.textOf(item)));
        this.items.set(id, item);
        row.appendChild(input);
        row.appendChild(label);
        body.appendChild(row);
      }
      /* ---------- events ---------- */
      onClick(e) {
        const target = e.target;
        if (target === this.dialog) {
          if (this.type === BUTTONS.NONE) this.hide();
          else this.pulse();
          return;
        }
        const button = target.closest(".dlg-action");
        if (!button || button.disabled || !this.footer || !this.footer.contains(button)) return;
        if (button.classList.contains("ok-action")) {
          if (this.config.selection && this.config.multiple) this.confirmMultiple(e);
          else if (this.config.selection) this.confirmSingle(e);
          else this.runAction("okClick", e);
        } else if (button.classList.contains("yes-action")) this.runAction("yesClick", e);
        else if (button.classList.contains("no-action")) this.runAction("noClick", e);
        else if (button.classList.contains("cancel-action")) this.runAction("cancelClick", e);
      }
      onChange(e) {
        const target = e.target, callbacks = this.callbacks;
        if (target.classList.contains("dlg-select-radio")) {
          if (target.checked && !this.config.confirmSelect) this.select(e, target);
        } else if (target.classList.contains("dlg-select-checkbox")) {
          if (this.config.maxSelect) this.enforceMax(target.checked);
        } else if (target.classList.contains("opt-out-cb")) {
          this.optOut = target.checked;
          if (callbacks.optOutChanged) callbacks.optOutChanged.call(this, target.checked);
        }
      }
      onInput(e) {
        const target = e.target;
        if (target.classList.contains("dlg-search")) this.filter(target.value);
      }
      onKeydown(e) {
        if (e.key === "Escape" || e.key === "Esc") {
          const target = e.target;
          e.preventDefault();
          if (target.classList && target.classList.contains("dlg-search") && target.value) {
            target.value = "";
            this.filter("");
            return;
          }
          e.stopPropagation();
          const cancel = this.footer && this.footer.querySelector(".cancel-action");
          if (this.type === BUTTONS.NONE) this.hide();
          else if (cancel && !cancel.disabled) cancel.click();
          else this.pulse();
        } else if (e.key === "Tab") this.trapFocus(e);
      }
      /* ---------- actions ---------- */
      get callbacks() {
        return this.config.callbacks || {};
      }
      runAction(name, e) {
        const callback = this.callbacks[name];
        if (callback) {
          callback.call(this, e);
          if (this.config.hideOnAction) this.hide();
        } else this.hide();
      }
      /** Single selection: an item was picked (or confirmed with OK) */
      select(e, input) {
        const item = this.items.get(input.id), value = this.valueOf(item), callback = this.callbacks.itemSelect;
        this.config.selectedValue = value;
        this.hide();
        if (callback) callback.call({ value }, e, item);
      }
      confirmSingle(e) {
        const checked = this.inputs(":checked")[0];
        if (checked) this.select(e, checked);
        else this.pulse();
      }
      confirmMultiple(e) {
        const items = this.inputs(":checked").map((input) => this.items.get(input.id)), values = items.map((item) => this.valueOf(item)), callbacks = this.callbacks;
        if (values.length < this.config.minSelect) {
          this.pulse();
          if (callbacks.minRequired) callbacks.minRequired.call(this, this.config.minSelect);
          return;
        }
        this.config.selectedValue = values;
        this.hide();
        if (callbacks.itemSelect) callbacks.itemSelect.call({ value: values }, e, items);
      }
      /**
       * Disables the unchecked items once `maxSelect` items are checked
       * @param notify Call `maxReached` if the maximum was just reached
       */
      enforceMax(notify) {
        const max = this.config.maxSelect;
        if (!max) return;
        const reached = this.inputs(":checked").length >= max;
        this.inputs(":not(:checked)").forEach((input) => {
          input.disabled = reached;
          input.parentNode.classList.toggle("item--disabled", reached);
        });
        const callback = this.callbacks.maxReached;
        if (reached && notify && callback) callback.call(this, max);
      }
      /** Hides the items that don't match the keyword, and the groups left empty */
      filter(keyword) {
        const body = this.body, onSearch = this.callbacks.onSearch, needle = keyword.toLowerCase();
        let group = null, groupHasMatch = false;
        const closeGroup = () => {
          if (group) group.classList.toggle("item--nomatch", !groupHasMatch);
        };
        Array.prototype.forEach.call(body.children, (row) => {
          if (row.classList.contains("select--group")) {
            closeGroup();
            group = row;
            groupHasMatch = false;
            return;
          }
          const input = row.querySelector("input"), item = input && this.items.get(input.id);
          if (item === void 0 || item === null) return;
          const matched = onSearch ? !!onSearch.call(this, item, keyword) : this.textOf(item).toLowerCase().indexOf(needle) >= 0;
          row.classList.toggle("item--nomatch", !matched);
          if (matched) groupHasMatch = true;
        });
        closeGroup();
        this.updateDividers();
      }
      /* ---------- presentation ---------- */
      inputs(filter) {
        const body = this.body;
        if (!body) return [];
        return Array.prototype.slice.call(body.querySelectorAll(`.dlg-select-item > input${filter}`));
      }
      valueOf(item) {
        return isPlainObject(item) ? item[this.config.valueField] : item;
      }
      textOf(item) {
        const text = isPlainObject(item) ? item[this.config.textField] : item;
        return text === null || text === void 0 ? "" : String(text);
      }
      applyLoading() {
        const dialog = this.dialog;
        if (!dialog) return;
        dialog.classList.toggle("dlg--loading", this.loadingState);
        if (this.wrapper) {
          if (this.loadingState) this.wrapper.setAttribute("aria-busy", "true");
          else this.wrapper.removeAttribute("aria-busy");
        }
        if (!this.footer) return;
        Array.prototype.forEach.call(this.footer.querySelectorAll(".dlg-action"), (button) => {
          button.disabled = this.loadingState && !(this.loadingCancellable && button.classList.contains("cancel-action"));
        });
      }
      applyDark() {
        if (!this.dialog) return;
        const mode = this.config.dark, dark = mode === "auto" ? !!(this.darkQuery && this.darkQuery.matches) : !!mode;
        this.dialog.classList.toggle("dlg--dark", dark);
      }
      /** Follows system color scheme changes while shown (`dark: 'auto'`) */
      watchScheme(on) {
        if (on) {
          if (this.config.dark !== "auto" || this.darkQuery || typeof window.matchMedia !== "function") return;
          this.darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
          if (this.darkQuery.addEventListener) this.darkQuery.addEventListener("change", this.onSchemeChange);
          else this.darkQuery.addListener(this.onSchemeChange);
        } else if (this.darkQuery) {
          if (this.darkQuery.removeEventListener) this.darkQuery.removeEventListener("change", this.onSchemeChange);
          else this.darkQuery.removeListener(this.onSchemeChange);
          this.darkQuery = null;
        }
      }
      /** Shows dividers above and below the content when it scrolls */
      updateDividers() {
        const body = this.body;
        if (!body) return;
        body.classList.toggle("content--scrolled", body.scrollTop > 0);
        body.classList.toggle("content--more", body.scrollTop + body.clientHeight < body.scrollHeight - 1);
      }
      /** Single selection: scrolls the selected item into view */
      scrollToSelected() {
        const body = this.body;
        if (!body || !this.config.selection || this.config.multiple) return;
        const checked = this.inputs(":checked")[0];
        if (!checked) return;
        const row = checked.parentNode;
        body.scrollTop = Math.max(0, row.offsetTop - (body.clientHeight - row.offsetHeight) / 2);
      }
      focusInitial() {
        const buttons = this.footer ? this.footer.querySelectorAll(".dlg-action:not(:disabled)") : [], checked = this.inputs(":checked")[0], target = buttons.length ? buttons[buttons.length - 1] : checked || this.wrapper;
        if (target) target.focus({ preventScroll: true });
      }
      /** Keeps Tab and Shift+Tab within the dialog */
      trapFocus(e) {
        const wrapper = this.wrapper;
        if (!wrapper) return;
        const radiosSeen = {}, focusable = Array.prototype.slice.call(wrapper.querySelectorAll(FOCUSABLE)).filter((el) => !el.closest(".item--nomatch")).filter((el) => {
          if (!(el instanceof HTMLInputElement) || el.type !== "radio") return true;
          const checked = wrapper.querySelector(`input[type="radio"][name="${el.name}"]:checked`);
          if (checked) return el === checked;
          if (radiosSeen[el.name]) return false;
          return radiosSeen[el.name] = true;
        });
        if (!focusable.length) {
          e.preventDefault();
          wrapper.focus();
          return;
        }
        const first = focusable[0], last = focusable[focusable.length - 1], active = document.activeElement;
        if (e.shiftKey && (active === first || active === wrapper)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
      /** Briefly scales the dialog: feedback that it can't be dismissed that way */
      pulse() {
        const dialog = this.dialog;
        if (!dialog) return;
        if (this.pulseTimer) clearTimeout(this.pulseTimer);
        dialog.classList.remove("dlg--pulse");
        void dialog.offsetWidth;
        dialog.classList.add("dlg--pulse");
        this.pulseTimer = setTimeout(() => {
          dialog.classList.remove("dlg--pulse");
          this.pulseTimer = null;
        }, HIDE_DURATION);
      }
    }
    function setRole(el, role, labelledBy) {
      el.setAttribute("role", role);
      if (labelledBy) el.setAttribute("aria-labelledby", labelledBy);
    }

    function duDialog(title, content, options) {
      return new Dialog(title, content, options);
    }
    ((duDialog2) => {
      duDialog2.NONE = BUTTONS.NONE;
      duDialog2.DEFAULT = BUTTONS.DEFAULT;
      duDialog2.OK_CANCEL = BUTTONS.OK_CANCEL;
      duDialog2.YES_NO_CANCEL = BUTTONS.YES_NO_CANCEL;
      duDialog2.defaults = setDefaults;
    })(duDialog || (duDialog = {}));
    var duDialog$1 = duDialog;

    return duDialog$1;

}));
