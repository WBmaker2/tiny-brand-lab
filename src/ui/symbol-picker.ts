import {
  filterSymbolIcons,
  SYMBOL_ICONS,
  SYMBOL_TAG_LABELS,
} from "../data/icons";
import {
  SYMBOL_BADGES,
  SYMBOL_BADGE_LABELS,
  SYMBOL_COLOR_LABELS,
  SYMBOL_COLOR_TOKENS,
  SYMBOL_SIZES,
  SYMBOL_SIZE_LABELS,
} from "../domain/brand";
import type { BrandProject, SymbolBadge, SymbolColorToken, SymbolId, SymbolSize, SymbolTag } from "../domain/types";
import { renderSymbolSvg } from "../render/brand-mark";
import { h, setChecked, setInputValue } from "./dom";
import type { KitControl, KitControlContext } from "./kit-context";

const TAGS: Array<SymbolTag | "all"> = ["all", "food", "nature", "study", "activity", "life"];
const SIZE_OPTIONS: Array<[SymbolSize, string]> = SYMBOL_SIZES.map((s) => [s, SYMBOL_SIZE_LABELS[s]]);
const BADGE_OPTIONS: Array<[SymbolBadge, string]> = SYMBOL_BADGES.map((b) => [b, SYMBOL_BADGE_LABELS[b]]);
const COLOR_OPTIONS: Array<[SymbolColorToken, string]> = SYMBOL_COLOR_TOKENS.map((c) => [c, SYMBOL_COLOR_LABELS[c]]);

/** 심볼 선택: 없음 + 24종(태그 필터·검색) + 크기·배지·색 */
export function createSymbolPicker(ctx: KitControlContext): KitControl {
  let activeTag: SymbolTag | "all" = "all";
  let query = "";

  const iconOptions = new Map<SymbolId | "none", { label: HTMLElement; input: HTMLInputElement }>();
  const sizeInputs = new Map<SymbolSize, HTMLInputElement>();
  const badgeInputs = new Map<SymbolBadge, HTMLInputElement>();
  const colorSelect = h("select", { class: "input", id: "kit-symbol-color" });
  const controlsWrap = h("div", { class: "symbol-extra" });
  const noSymbolNote = h("p", {
    class: "field__hint symbol-none-note",
    text: "심볼을 고르면 크기·모양 배지·아이콘 색을 바꿀 수 있어요.",
  });
  const emptyFilter = h("p", { class: "field__hint", text: "조건에 맞는 심볼이 없어요. 다른 낱말로 찾아보세요.", hidden: true });
  const grid = h("div", {
    class: "symbol-grid",
    attrs: { role: "radiogroup", "aria-label": "브랜드 심볼 24종" },
  });

  const selectSymbol = (id: SymbolId | "none") => {
    const current = ctx.getProject();
    if (current.symbol.id === id) return;
    const nextBadge = id !== "none" && current.symbol.badge === "none" ? "circle" : current.symbol.badge;
    ctx.update(
      { symbol: { ...current.symbol, id, badge: nextBadge } },
      id === "none" ? "심볼을 없앴어요." : `‘${iconName(id)}’ 심볼을 골랐어요.`,
    );
  };

  const iconName = (id: SymbolId | "none"): string =>
    id === "none" ? "없음" : (SYMBOL_ICONS.find((icon) => icon.id === id)?.name ?? id);

  // "없음" 옵션
  {
    const input = h("input", {
      type: "radio",
      class: "sr-only",
      name: "kit-symbol",
      value: "none",
      on: { change: () => selectSymbol("none") },
    });
    const label = h(
      "label",
      { class: "icon-option icon-option--none", attrs: { "data-symbol": "none", title: "심볼 없음" } },
      input,
      h("span", { class: "icon-option__glyph", text: "∅", attrs: { "aria-hidden": "true" } }),
      h("span", { class: "icon-option__name", text: "없음" }),
    );
    iconOptions.set("none", { label, input });
    grid.appendChild(label);
  }

  for (const icon of SYMBOL_ICONS) {
    const input = h("input", {
      type: "radio",
      class: "sr-only",
      name: "kit-symbol",
      value: icon.id,
      on: { change: () => selectSymbol(icon.id) },
    });
    const label = h(
      "label",
      {
        class: "icon-option",
        attrs: { "data-symbol": icon.id, "data-tag": icon.tag, title: `${icon.name} (${SYMBOL_TAG_LABELS[icon.tag]})` },
      },
      input,
      h("span", { class: "icon-option__glyph" }, renderSymbolSvg(icon.id, { size: 28 })),
      h("span", { class: "icon-option__name", text: icon.name }),
    );
    iconOptions.set(icon.id, { label, input });
    grid.appendChild(label);
  }

  const applyFilter = () => {
    const matches = new Set(filterSymbolIcons(query, activeTag).map((icon) => icon.id));
    let visible = 0;
    for (const [id, option] of iconOptions) {
      if (id === "none") {
        option.label.hidden = activeTag !== "all" || query.trim().length > 0;
        if (!option.label.hidden) visible += 1;
        continue;
      }
      const show = matches.has(id);
      option.label.hidden = !show;
      if (show) visible += 1;
    }
    emptyFilter.hidden = visible > 0;
  };

  const tagButtons = TAGS.map((tag) => {
    const text = tag === "all" ? "전체" : SYMBOL_TAG_LABELS[tag];
    const button = h("button", {
      type: "button",
      class: "chip-toggle",
      text,
      attrs: { "aria-pressed": tag === "all" ? "true" : "false", "data-tag": tag },
      on: {
        click: () => {
          activeTag = tag;
          for (const [btn, btnTag] of tagButtonPairs) {
            btn.setAttribute("aria-pressed", btnTag === tag ? "true" : "false");
            btn.classList.toggle("chip-toggle--active", btnTag === tag);
          }
          applyFilter();
        },
      },
    });
    return button;
  });
  const tagButtonPairs = tagButtons.map((button, index) => [button, TAGS[index]] as const);

  const searchInput = h("input", {
    type: "search",
    class: "input input--search",
    id: "kit-symbol-search",
    placeholder: "심볼 찾기 (예: 팝콘, 별, 바다)",
    attrs: { "aria-label": "심볼 검색" },
    on: {
      input: () => {
        query = searchInput.value;
        applyFilter();
      },
    },
  });

  // 크기
  const sizeGroup = h(
    "div",
    { class: "segmented", attrs: { role: "radiogroup", "aria-label": "심볼 크기" } },
    SIZE_OPTIONS.map(([value, label]) => {
      const input = h("input", {
        type: "radio",
        class: "sr-only",
        name: "kit-symbol-size",
        value,
        on: {
          change: () => {
            if (!input.checked) return;
            const current = ctx.getProject();
            ctx.update({ symbol: { ...current.symbol, size: value } });
          },
        },
      });
      sizeInputs.set(value, input);
      return h("label", { class: "segmented__item" }, input, h("span", { text: label }));
    }),
  );

  // 모양 배지
  const badgeGroup = h(
    "div",
    { class: "segmented segmented--wrap", attrs: { role: "radiogroup", "aria-label": "모양 배지" } },
    BADGE_OPTIONS.map(([value, label]) => {
      const input = h("input", {
        type: "radio",
        class: "sr-only",
        name: "kit-symbol-badge",
        value,
        on: {
          change: () => {
            if (!input.checked) return;
            const current = ctx.getProject();
            ctx.update({ symbol: { ...current.symbol, badge: value } });
          },
        },
      });
      badgeInputs.set(value, input);
      return h("label", { class: "segmented__item" }, input, h("span", { text: label }));
    }),
  );

  // 아이콘 색
  for (const [value, label] of COLOR_OPTIONS) {
    colorSelect.appendChild(h("option", { value, text: label }));
  }
  colorSelect.addEventListener("change", () => {
    const current = ctx.getProject();
    ctx.update({
      symbol: { ...current.symbol, colorToken: colorSelect.value as SymbolColorToken },
    });
  });

  controlsWrap.append(
    h("div", { class: "kit-field" }, h("span", { class: "kit-field__label", text: "크기" }), sizeGroup),
    h("div", { class: "kit-field" }, h("span", { class: "kit-field__label", text: "모양 배지" }), badgeGroup),
    h(
      "div",
      { class: "kit-field kit-field--inline" },
      h("label", { class: "kit-field__label", for: "kit-symbol-color", text: "아이콘 색" }),
      colorSelect,
    ),
  );

  const el = h(
    "div",
    { class: "symbol-picker" },
    h("div", { class: "symbol-filters" },
      searchInput,
      h("div", { class: "chip-toggles", attrs: { role: "group", "aria-label": "심볼 종류로 거르기" } }, tagButtons),
    ),
    emptyFilter,
    grid,
    noSymbolNote,
    controlsWrap,
  );

  applyFilter();

  const sync = (project: BrandProject) => {
    const symbol = project.symbol;
    for (const [id, option] of iconOptions) {
      setChecked(option.input, symbol.id === id);
      option.label.classList.toggle("icon-option--active", symbol.id === id);
    }
    const hasSymbol = symbol.id !== "none";
    for (const [value, input] of sizeInputs) setChecked(input, symbol.size === value);
    for (const [value, input] of badgeInputs) setChecked(input, symbol.badge === value);
    for (const input of [...sizeInputs.values(), ...badgeInputs.values()]) input.disabled = !hasSymbol;
    colorSelect.disabled = !hasSymbol;
    setInputValue(colorSelect, symbol.colorToken);
    noSymbolNote.hidden = hasSymbol;
    controlsWrap.classList.toggle("symbol-extra--disabled", !hasSymbol);
    // "없음"을 골랐을 때도 배지 옵션이 비활성으로 보이게
    for (const label of el.querySelectorAll<HTMLElement>(".segmented__item")) {
      const input = label.querySelector<HTMLInputElement>("input");
      label.classList.toggle("segmented__item--disabled", Boolean(input?.disabled));
    }
  };

  return { el, sync };
}
