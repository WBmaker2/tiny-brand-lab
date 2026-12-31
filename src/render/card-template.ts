import type { BrandProject } from "../domain/types";
import { L } from "../i18n/lang";
import { createAccentBar, createTemplateRoot, fitTextBlock } from "./base";
import { bodyFontStack, makeDiv, renderMark, SYMBOL_SIZE_FACTOR } from "./brand-mark";
import type { TemplateRenderResult } from "./types";

/**
 * 명함 템플릿 (900×540px = 90×54mm 비율 5:3).
 * 심볼 + 이름 + 슬로건 + 연락처 두 줄. PNG 1800×1080, A4 1장에 8장 인쇄.
 */
export function renderCardTemplate(project: BrandProject): TemplateRenderResult {
  const { el, tokens } = createTemplateRoot(project, "card", {
    patternScale: 0.85,
    patternStrength: 0.6,
  });
  const warnings: string[] = [];
  const align = project.signAlign;
  const centered = align === "center";

  const content = makeDiv("tbl-card__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    padding: "46px 52px 40px 52px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: centered ? "center" : "flex-start",
    gap: "18px",
    textAlign: centered ? "center" : "left",
  });

  const layout = project.layout;
  const titleBase = 64;
  const showSymbol = layout !== "wordmarkOnly" && project.symbol.id !== "none";
  const symbolPx = showSymbol
    ? Math.round(titleBase * 1.12 * SYMBOL_SIZE_FACTOR[project.symbol.size])
    : 0;
  const gap = 22;
  const titleMaxWidth = 900 - 104 - (showSymbol ? symbolPx + gap : 0);

  const mark = renderMark(project, tokens, {
    layout,
    titleBase,
    titleMin: 30,
    titleMaxWidth,
    titleMaxLines: 1,
    titleColor: tokens.text,
    sloganBase: 23,
    sloganMin: 13,
    sloganMaxWidth: titleMaxWidth,
    sloganMaxLines: 1,
    sloganColor: tokens.text,
    showSlogan: true,
    align,
    behindHex: tokens.background,
    symbolPx,
    gapPx: gap,
    className: "tbl-card__mark",
  });
  if (mark.overflow) {
    warnings.push(
      L(
        "이름이나 슬로건이 길어 명함에서 일부가 잘렸어요.",
        "The name or slogan is too long, so part of it was cut off on the card.",
      ),
    );
  }
  content.appendChild(mark.el);

  const lines = [project.cardInfo.line1.trim(), project.cardInfo.line2.trim()].filter(
    (line) => line.length > 0,
  );
  if (lines.length > 0) {
    const divider = makeDiv("tbl-card__divider", {
      width: centered ? "56px" : "48px",
      height: "4px",
      borderRadius: "2px",
      background: tokens.accent,
      flex: "none",
    });
    content.appendChild(divider);
    const info = makeDiv("tbl-card__info", {
      display: "flex",
      flexDirection: "column",
      alignItems: centered ? "center" : "flex-start",
      gap: "2px",
    });
    for (const line of lines) {
      const block = fitTextBlock(line, {
        maxWidth: 900 - 104,
        maxLines: 1,
        baseSize: 19,
        minSize: 12,
        fontFamily: bodyFontStack(project.fontPair),
        color: tokens.text,
        lineHeight: 1.35,
        align: centered ? "center" : "left",
      });
      if (block.overflow) {
        warnings.push(
          L(
            "연락처 줄이 길어 명함에서 잘렸어요.",
            "A contact line is too long and was cut off on the card.",
          ),
        );
      }
      info.appendChild(block.el);
    }
    content.appendChild(info);
  }

  el.appendChild(content);
  const bar = createAccentBar(tokens, 12);
  Object.assign(bar.style, { position: "absolute", left: "0", right: "0", bottom: "0" });
  el.appendChild(bar);

  return { el, overflow: warnings.length > 0, warnings };
}
