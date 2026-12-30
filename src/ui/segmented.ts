import { h, setChecked } from "./dom";

export type SegmentedOption<T extends string> = { value: T; label: string };

export type SegmentedGroupHandle<T extends string> = {
  el: HTMLElement;
  sync: (value: T) => void;
  setDisabled: (disabled: boolean) => void;
};

/** 알약 모양 단일 선택 그룹 (진짜 radio 입력을 시각적으로만 꾸민다) */
export function createSegmented<T extends string>(options: {
  name: string;
  label: string;
  labelId?: string;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  wrap?: boolean;
  /** 콤팩트한 한 줄(라벨 없이)로 쓸 때 */
  inlineLabel?: boolean;
}): SegmentedGroupHandle<T> {
  const labelId = options.labelId ?? `${options.name}-label`;
  const inputs = new Map<T, HTMLInputElement>();
  const labels: HTMLElement[] = [];
  const group = h("div", {
    class: `segmented${options.wrap ? " segmented--wrap" : ""}`,
    attrs: { role: "radiogroup", "aria-labelledby": options.inlineLabel ? undefined : labelId, "aria-label": options.inlineLabel ? options.label : undefined },
  });
  for (const option of options.options) {
    const input = h("input", {
      type: "radio",
      class: "sr-only",
      name: options.name,
      value: option.value,
      on: {
        change: () => {
          if (input.checked) {
            sync(option.value);
            options.onChange(option.value);
          }
        },
      },
    });
    inputs.set(option.value, input);
    labels.push(h("label", { class: "segmented__item" }, input, h("span", { text: option.label })));
    group.appendChild(labels[labels.length - 1]);
  }

  const sync = (value: T) => {
    inputs.forEach((input, key) => {
      const checked = key === value;
      setChecked(input, checked);
      input.parentElement?.classList.toggle("segmented__item--active", checked);
    });
  };

  const setDisabled = (disabled: boolean) => {
    inputs.forEach((input) => {
      input.disabled = disabled;
      input.parentElement?.classList.toggle("segmented__item--disabled", disabled);
    });
  };

  const el = options.inlineLabel
    ? group
    : h(
        "div",
        { class: "kit-field" },
        h("span", { class: "kit-field__label", id: labelId, text: options.label }),
        group,
      );

  return { el, sync, setDisabled };
}
