import { PALETTES, PALETTE_TOKEN_LABELS, PALETTE_TOKEN_ORDER } from "../data/palettes";
import { isValidHex, normalizeHex } from "../domain/contrast";
import { cleanTokens, effectiveTokens, recommendPalettes } from "../domain/palette";
import { L } from "../i18n/lang";
import type { BrandProject, Palette, PaletteTokenName } from "../domain/types";
import { h, setChecked, setInputValue } from "./dom";
import type { KitControl, KitControlContext } from "./kit-context";

/** 팔레트 선택: 추천 3종 + 전체 12종 + 5색 직접 지정 */
export function createPalettePicker(ctx: KitControlContext): KitControl {
  const project = ctx.getProject();
  const radiosById = new Map<string, HTMLInputElement[]>();
  const optionLabels: HTMLElement[] = [];
  const customTokenInputs = new Map<
    PaletteTokenName,
    { color: HTMLInputElement; hex: HTMLInputElement; error: HTMLElement }
  >();
  const customStatus = h("p", { class: "palette-custom-status", attrs: { "aria-live": "polite" } });
  const customDetails = h("details", { class: "custom-colors" });

  const clearColorErrors = () => {
    for (const { error, hex } of customTokenInputs.values()) {
      error.hidden = true;
      error.textContent = "";
      hex.setAttribute("aria-invalid", "false");
    }
  };

  const applyToken = (token: PaletteTokenName, hex: string) => {
    const current = ctx.getProject();
    const tokens = effectiveTokens(current);
    const normalized = normalizeHex(hex);
    if (!normalized) return;
    if (tokens[token] === normalized) return;
    ctx.update({
      paletteId: null,
      customPalette: { ...tokens, [token]: normalized },
    });
  };

  const selectPreset = (palette: Palette) => {
    const current = ctx.getProject();
    if (current.paletteId === palette.id) return;
    const tokens = cleanTokens(palette.tokens);
    if (!tokens) return;
    ctx.update(
      { paletteId: palette.id, customPalette: tokens },
      L(`‘${palette.name}’ 팔레트를 골랐어요.`, `Selected the ‘${palette.name}’ palette.`),
    );
  };

  const buildPaletteOption = (palette: Palette, showRecommended: boolean): { label: HTMLElement; input: HTMLInputElement } => {
    const input = h("input", {
      type: "radio",
      class: "sr-only",
      name: "kit-palette",
      value: palette.id,
      on: { change: () => selectPreset(palette) },
    });
    const list = radiosById.get(palette.id) ?? [];
    list.push(input);
    radiosById.set(palette.id, list);

    const swatches = h(
      "span",
      { class: "palette-option__swatches", attrs: { "aria-hidden": "true" } },
      PALETTE_TOKEN_ORDER.map((token) =>
        h("span", { class: "palette-swatch", style: { background: palette.tokens[token] } }),
      ),
    );
    const body = h(
      "span",
      { class: "palette-option__body" },
      swatches,
      h(
        "span",
        { class: "palette-option__text" },
        h("span", { class: "palette-option__name" },
          h("strong", { text: palette.name }),
          showRecommended ? h("span", { class: "badge badge--accent", text: L("추천", "Recommended") }) : null,
        ),
        h("span", { class: "palette-option__feel", text: palette.feel }),
      ),
    );
    const label = h("label", { class: "palette-option" }, input, body);
    optionLabels.push(label);
    return { label, input };
  };

  const recommended = recommendPalettes(project.useCase, project.tone);
  const recommendedIds = new Set(recommended.map((p) => p.id));

  const recommendedSection = h(
    "div",
    { class: "palette-section" },
    h("h3", { class: "kit-subtitle", text: L("이 업종·분위기에 어울려요", "Fits this category and mood") }),
    h(
      "div",
      { class: "palette-grid palette-grid--recommended", attrs: { role: "radiogroup", "aria-label": L("추천 팔레트 3종", "3 recommended palettes") } },
      recommended.map((palette) => buildPaletteOption(palette, true).label),
    ),
  );

  const allSection = h(
    "div",
    { class: "palette-section" },
    h("h3", { class: "kit-subtitle", text: L("전체 팔레트 24종", "All 24 palettes") }),
    h(
      "div",
      { class: "palette-grid", attrs: { role: "radiogroup", "aria-label": L("전체 팔레트 24종", "All 24 palettes") } },
      PALETTES.map((palette) => buildPaletteOption(palette, recommendedIds.has(palette.id)).label),
    ),
  );

  // ── 5색 직접 바꾸기 ─────────────────────────────────────
  const initialTokens = effectiveTokens(project);
  const customRows = PALETTE_TOKEN_ORDER.map((token) => {
    const ids = `custom-color-${token}`;
    const error = h("p", { class: "field__error", id: `${ids}-error`, role: "alert", hidden: true });
    const color = h("input", {
      type: "color",
      class: "color-input",
      id: `${ids}-picker`,
      value: initialTokens[token],
      attrs: { "aria-label": L(`${PALETTE_TOKEN_LABELS[token]} 색 고르기`, `Choose ${PALETTE_TOKEN_LABELS[token]} color`) },
      on: {
        input: () => {
          applyToken(token, color.value);
        },
      },
    });
    const hex = h("input", {
      type: "text",
      class: "input input--hex",
      id: `${ids}-hex`,
      value: initialTokens[token],
      maxLength: 7,
      spellcheck: false,
      autocomplete: "off",
      attrs: {
        "aria-label": L(`${PALETTE_TOKEN_LABELS[token]} hex 코드`, `${PALETTE_TOKEN_LABELS[token]} hex code`),
        "aria-describedby": `${ids}-error`,
        "aria-invalid": "false",
        inputmode: "text",
      },
      on: {
        input: () => {
          const value = hex.value.trim();
          if (isValidHex(value)) {
            error.hidden = true;
            hex.setAttribute("aria-invalid", "false");
            applyToken(token, value);
          }
        },
        blur: () => {
          const normalized = normalizeHex(hex.value);
          if (!normalized) {
            const currentHex = effectiveTokens(ctx.getProject())[token];
            error.textContent = L(
              "hex 색은 #RRGGBB 형식으로 적어 주세요. (예: #ffd166)",
              "Write the hex color as #RRGGBB. (e.g. #ffd166)",
            );
            error.hidden = false;
            hex.setAttribute("aria-invalid", "true");
            setInputValue(hex, currentHex);
          } else {
            error.hidden = true;
            hex.setAttribute("aria-invalid", "false");
            setInputValue(hex, normalized);
            applyToken(token, normalized);
          }
        },
      },
    });
    customTokenInputs.set(token, { color, hex, error });
    return h(
      "div",
      { class: "custom-color-row" },
      h("label", { class: "custom-color-row__label", for: `${ids}-hex`, text: PALETTE_TOKEN_LABELS[token] }),
      color,
      hex,
      error,
    );
  });

  customDetails.append(
    h("summary", {
      class: "custom-colors__summary",
      text: L(
        "5색 직접 바꾸기 (대표색·보조색·포인트색·배경색·글자색)",
        "Edit the 5 colors yourself (primary, secondary, accent, background, text)",
      ),
    }),
    h("p", {
      class: "field__hint",
      text: L(
        "색을 바꾸면 ‘내가 만든 팔레트’가 돼요. 글자색과 배경색 대비가 4.5:1보다 낮으면 경고가 떠요.",
        "Changing a color creates a ‘custom palette’. A warning appears if text/background contrast drops below 4.5:1.",
      ),
    }),
    ...customRows,
  );

  const el = h(
    "div",
    { class: "palette-picker" },
    recommendedSection,
    allSection,
    customStatus,
    customDetails,
  );

  return {
    el,
    sync: (next: BrandProject) => {
      const tokens = effectiveTokens(next);
      for (const [id, inputs] of radiosById) {
        for (const input of inputs) setChecked(input, next.paletteId === id);
      }
      for (const label of optionLabels) {
        label.classList.remove("palette-option--active");
        const input = label.querySelector<HTMLInputElement>("input");
        if (input?.checked) label.classList.add("palette-option--active");
      }
      // 라디오가 하나도 선택되지 않은 경우(내가 만든 팔레트) 표시
      const custom = next.paletteId === null;
      customStatus.textContent = custom ? L("지금은 ‘내가 만든 팔레트’를 쓰고 있어요.", "You're using a ‘custom palette’ right now.") : "";
      customStatus.hidden = !custom;
      el.classList.toggle("palette-picker--custom", custom);

      for (const token of PALETTE_TOKEN_ORDER) {
        const inputs = customTokenInputs.get(token);
        if (!inputs) continue;
        setInputValue(inputs.color, tokens[token]);
        const focused = document.activeElement === inputs.hex;
        if (!focused) setInputValue(inputs.hex, tokens[token]);
      }
      // 프리셋이 아닌 상태에서 오류가 남아 있으면 지운다
      if (custom) clearColorErrors();
    },
  };
}
