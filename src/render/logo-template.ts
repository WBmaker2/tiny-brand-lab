import type { BrandProject } from "../domain/types";
import { L } from "../i18n/lang";
import { createTemplateRoot } from "./base";
import { makeDiv, renderMark, renderSymbolHero, SYMBOL_SIZE_FACTOR } from "./brand-mark";
import type { TemplateRenderResult } from "./types";

/**
 * 로고 카드 템플릿 (1080×1080, 1:1).
 * 심볼 + 이름(또는 심볼만), 배경 있음/투명(알파) 선택.
 */
export function renderLogoTemplate(project: BrandProject): TemplateRenderResult {
  const transparent = project.logoTransparent;
  const { el, tokens, meta } = createTemplateRoot(project, "logo", {
    transparent,
    patternScale: 1.4,
    patternStrength: 0.8,
  });
  const warnings: string[] = [];

  const content = makeDiv("tbl-logo__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "96px",
    gap: "28px",
    textAlign: "center",
  });

  if (project.logoMode === "symbolOnly") {
    const size = Math.round(meta.width * (project.symbol.id !== "none" ? 0.5 : 0.42));
    const hero = renderSymbolHero(project, tokens, { sizePx: size, behindHex: tokens.background });
    content.appendChild(hero);
    el.appendChild(content);
    return { el, overflow: false, warnings };
  }

  const layout = project.layout;
  const titleBase = 150;
  const showSymbol = layout !== "wordmarkOnly" && project.symbol.id !== "none";
  const symbolPx = showSymbol
    ? Math.round(titleBase * 0.92 * SYMBOL_SIZE_FACTOR[project.symbol.size])
    : 0;
  const gap = 36;
  const horizontalRoom = meta.width - 200;
  const titleMaxWidth =
    layout === "horizontal" && showSymbol ? horizontalRoom - symbolPx - gap : horizontalRoom;

  const mark = renderMark(project, tokens, {
    layout,
    titleBase,
    titleMin: 44,
    titleMaxWidth,
    titleMaxLines: 2,
    titleColor: tokens.text,
    sloganBase: 38,
    sloganMin: 21,
    sloganMaxWidth: titleMaxWidth,
    sloganMaxLines: 1,
    sloganColor: tokens.text,
    showSlogan: true,
    align: "center",
    behindHex: tokens.background,
    symbolPx,
    gapPx: gap,
    className: "tbl-logo__mark",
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

  return { el, overflow: mark.overflow, warnings };
}
