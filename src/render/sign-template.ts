import type { BrandProject } from "../domain/types";
import { L } from "../i18n/lang";
import { createAccentBar, createTemplateRoot } from "./base";
import { makeDiv, renderMark, SYMBOL_SIZE_FACTOR } from "./brand-mark";
import type { TemplateRenderResult } from "./types";

/**
 * 간판 템플릿 (1200×400, 3:1).
 * 심볼 + 이름 + 슬로건(선택), 배경 패턴 3종, 좌측/중앙 정렬 2종.
 */
export function renderSignTemplate(project: BrandProject): TemplateRenderResult {
  const { el, tokens, meta } = createTemplateRoot(project, "sign", {
    patternScale: 1.25,
    patternStrength: 0.85,
  });
  const warnings: string[] = [];
  const align = project.signAlign === "center" ? "center" : "left";
  const padX = 64;
  const padTop = 40;
  const barHeight = 18;
  const padBottom = barHeight + 34;
  const gap = 40;
  const titleBase = 112;

  const showSymbol = project.layout !== "wordmarkOnly" && project.symbol.id !== "none";
  const symbolPx = showSymbol
    ? Math.round(titleBase * 1.12 * SYMBOL_SIZE_FACTOR[project.symbol.size])
    : 0;
  const titleMaxWidth = meta.width - padX * 2 - (showSymbol ? symbolPx + gap : 0);

  const content = makeDiv("tbl-sign__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: align === "center" ? "center" : "flex-start",
    padding: `${padTop}px ${padX}px ${padBottom}px`,
  });

  const mark = renderMark(project, tokens, {
    titleBase,
    titleMin: 42,
    titleMaxWidth,
    titleMaxLines: 1,
    titleColor: tokens.text,
    sloganBase: 32,
    sloganMin: 19,
    sloganMaxWidth: titleMaxWidth,
    sloganMaxLines: 1,
    sloganColor: tokens.text,
    showSlogan: true,
    align,
    behindHex: tokens.background,
    symbolPx,
    gapPx: gap,
    className: "tbl-sign__mark",
  });
  if (mark.overflow) {
    warnings.push(
      L(
        "이름이나 슬로건이 길어 일부가 잘렸어요. 조금 짧게 줄여 주세요.",
        "The name or slogan is too long, so part of it was cut off. Please make it a little shorter.",
      ),
    );
  }
  content.appendChild(mark.el);
  el.appendChild(content);

  const bar = createAccentBar(tokens, barHeight);
  Object.assign(bar.style, { position: "absolute", left: "0", right: "0", bottom: "0" });
  el.appendChild(bar);

  return { el, overflow: mark.overflow, warnings };
}
