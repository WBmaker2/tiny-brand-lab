import { append, h, type Child } from "./dom";

export type TextFieldOptions = {
  id: string;
  label: string;
  value?: string;
  maxLength?: number;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  rows?: number;
  inputMode?: "text" | "numeric" | "decimal";
  /** 글자 수 표시 (예: "3 / 12") */
  showCount?: boolean;
  labelHidden?: boolean;
  onInput?: (value: string, input: HTMLInputElement | HTMLTextAreaElement) => void;
  onBlur?: (value: string, input: HTMLInputElement | HTMLTextAreaElement) => void;
  onKeydown?: (event: KeyboardEvent, input: HTMLInputElement | HTMLTextAreaElement) => void;
};

export type TextFieldHandle = {
  wrap: HTMLElement;
  input: HTMLInputElement | HTMLTextAreaElement;
  errorEl: HTMLElement;
  counterEl: HTMLElement | null;
  setError: (message: string | null) => void;
  setValue: (value: string) => void;
};

export function countText(text: string): string {
  return String([...text].length);
}

/** 레이블·도움말·오류·글자 수가 붙은 텍스트 입력 */
export function createTextField(options: TextFieldOptions): TextFieldHandle {
  const hintId = options.hint ? `${options.id}-hint` : undefined;
  const errorId = `${options.id}-error`;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ");
  const commonProps = {
    id: options.id,
    class: "input",
    maxLength: options.maxLength,
    placeholder: options.placeholder,
    attrs: {
      "aria-describedby": describedBy || undefined,
      "aria-invalid": "false",
      inputmode: options.inputMode,
      autocomplete: "off",
      spellcheck: "false",
    },
  };
  const input = options.multiline
    ? h("textarea", {
        ...commonProps,
        rows: options.rows ?? 3,
        value: options.value ?? "",
      })
    : h("input", {
        ...commonProps,
        type: "text",
        value: options.value ?? "",
      });

  const counterEl = options.showCount
    ? h("span", { class: "field__counter", text: `${[...(options.value ?? "")].length} / ${options.maxLength ?? "∞"}` })
    : null;
  const errorEl = h("p", { class: "field__error", id: errorId, role: "alert", hidden: true });
  const labelEl = h("label", {
    class: options.labelHidden ? "sr-only" : "field__label",
    for: options.id,
    text: options.label,
  });
  const hintEl = options.hint ? h("p", { class: "field__hint", id: hintId, text: options.hint }) : null;

  input.addEventListener("input", () => {
    if (counterEl && options.maxLength) {
      counterEl.textContent = `${[...input.value].length} / ${options.maxLength}`;
    }
    options.onInput?.(input.value, input);
  });
  input.addEventListener("blur", () => {
    options.onBlur?.(input.value, input);
  });
  input.addEventListener("keydown", (event) => {
    options.onKeydown?.(event as KeyboardEvent, input);
  });

  const top = h("div", { class: "field__top" }, labelEl, counterEl);
  const wrap = h(
    "div",
    { class: "field" },
    top,
    input,
    hintEl,
    errorEl,
  );

  return {
    wrap,
    input,
    errorEl,
    counterEl,
    setError: (message) => {
      errorEl.textContent = message ?? "";
      errorEl.hidden = !message;
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (counterEl && options.maxLength) {
        counterEl.textContent = `${[...input.value].length} / ${options.maxLength}`;
      }
    },
    setValue: (value) => {
      if (input.value !== value) input.value = value;
      if (counterEl && options.maxLength) {
        counterEl.textContent = `${[...value].length} / ${options.maxLength}`;
      }
    },
  };
}

/** fieldset + legend 묶음 */
export function createFieldGroup(
  legend: string,
  children: Child[],
  options: { hint?: string; className?: string; role?: string; labelledBy?: string } = {},
): HTMLFieldSetElement {
  const fieldset = h("fieldset", {
    class: `field-group${options.className ? ` ${options.className}` : ""}`,
    attrs: options.role ? { role: options.role, "aria-labelledby": options.labelledBy } : undefined,
  });
  if (legend) {
    fieldset.appendChild(h("legend", { class: "field-group__legend", text: legend, id: options.labelledBy }));
  }
  append(fieldset, ...children);
  if (options.hint) {
    fieldset.appendChild(h("p", { class: "field__hint", text: options.hint }));
  }
  return fieldset;
}
