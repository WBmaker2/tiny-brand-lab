import { getFontPair } from "../data/fonts";
import { getSymbolIcon, ICON_STROKE_WIDTH, ICON_VIEWBOX } from "../data/icons";
import { contrastRatio, formatRatio, pickReadableColor } from "../domain/contrast";
import { effectiveTokens } from "../domain/palette";
import type {
  BrandProject,
  FontPairId,
  LayoutId,
  PaletteTokens,
  SymbolBadge,
  SymbolChoice,
  SymbolColorToken,
  SymbolId,
  TemplateId,
} from "../domain/types";
import { L } from "../i18n/lang";
import { fitText } from "./fit-text";
import { patternBackground } from "./patterns";

export function titleFontStack(pair: FontPairId): string {
  return `"${getFontPair(pair).titleFamily}", "Gowun Dodum", sans-serif`;
}

export function bodyFontStack(pair: FontPairId): string {
  return `"${getFontPair(pair).bodyFamily}", "Gowun Dodum", sans-serif`;
}

const SVG_NS = "http://www.w3.org/2000/svg";

export function makeDiv(className = "", style: Partial<CSSStyleDeclaration> = {}): HTMLDivElement {
  const node = document.createElement("div");
  if (className) node.className = className;
  if (Object.keys(style).length > 0) Object.assign(node.style, style);
  return node;
}

/** 심볼 SVG 한 개를 자기완결 인라인 SVG로 만든다 (외부 <use> 참조 없음) */
export function renderSymbolSvg(
  symbolId: SymbolId,
  options: { size: number; color?: string; strokeWidth?: number },
): SVGSVGElement {
  const icon = getSymbolIcon(symbolId);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", ICON_VIEWBOX);
  svg.setAttribute("width", String(options.size));
  svg.setAttribute("height", String(options.size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.style.display = "block";
  svg.style.width = `${options.size}px`;
  svg.style.height = `${options.size}px`;
  svg.style.flex = "none";
  if (options.color) svg.style.color = options.color;
  const g = document.createElementNS(SVG_NS, "g");
  g.setAttribute("fill", "none");
  g.setAttribute("stroke", "currentColor");
  g.setAttribute("stroke-width", String(options.strokeWidth ?? ICON_STROKE_WIDTH));
  g.setAttribute("stroke-linecap", "round");
  g.setAttribute("stroke-linejoin", "round");
  // icons.ts의 내장 SVG만 넣는다. 사용자 입력은 절대 innerHTML로 넣지 않는다.
  g.innerHTML = icon ? icon.body : "";
  svg.appendChild(g);
  return svg;
}

export function badgeBorderRadius(badge: SymbolBadge): string {
  switch (badge) {
    case "circle":
      return "50%";
    case "rounded":
      return "28%";
    case "drop":
      return "0 50% 50% 50%";
    default:
      return "0";
  }
}

export const SYMBOL_SIZE_FACTOR: Record<SymbolChoice["size"], number> = {
  sm: 0.76,
  md: 1,
  lg: 1.3,
};

/** 배지·심볼에 쓸 배경과 아이콘 색을 대비에 맞춰 고른다 */
export function computeSymbolStyle(
  symbol: SymbolChoice,
  tokens: PaletteTokens,
  behindHex: string,
): { hasBadge: boolean; badgeBg: string; contextHex: string; iconColor: string } {
  const hasBadge = symbol.badge !== "none" && symbol.id !== "none";
  const badgeBg = symbol.colorToken === "primary" ? tokens.secondary : tokens.primary;
  const contextHex = hasBadge ? badgeBg : behindHex;
  const preferred = tokens[symbol.colorToken];
  const candidates = [
    preferred,
    tokens.accent,
    tokens.background,
    tokens.text,
    tokens.primary,
    tokens.secondary,
  ];
  const iconColor = pickReadableColor(contextHex, candidates, preferred, 3);
  return { hasBadge, badgeBg, contextHex, iconColor };
}

/**
 * 심볼 + 모양 배지를 그린다. 반환한 요소의 크기는 sizePx × sizePx.
 * symbol.id가 "none"이면 빈 자리 표시 상자만 돌려준다(호출부에서 먼저 걸러 쓰는 것을 권장).
 */
export function renderSymbolBadge(
  symbol: SymbolChoice,
  tokens: PaletteTokens,
  options: { sizePx: number; behindHex: string },
): HTMLElement {
  const size = Math.max(8, Math.round(options.sizePx));
  const wrap = makeDiv("tbl-symbol", {
    width: `${size}px`,
    height: `${size}px`,
    position: "relative",
    display: "grid",
    placeItems: "center",
    flex: "none",
  });
  if (symbol.id === "none") return wrap;

  const { hasBadge, badgeBg, iconColor } = computeSymbolStyle(symbol, tokens, options.behindHex);
  if (!hasBadge) {
    wrap.appendChild(renderSymbolSvg(symbol.id, { size: Math.round(size * 0.94), color: iconColor }));
    return wrap;
  }

  if (symbol.badge === "drop") {
    const shape = makeDiv("tbl-symbol__badge", {
      position: "absolute",
      inset: "14%",
      background: badgeBg,
      borderRadius: "0 50% 50% 50%",
      transform: "rotate(45deg)",
    });
    wrap.appendChild(shape);
    const icon = renderSymbolSvg(symbol.id, { size: Math.round(size * 0.46), color: iconColor });
    icon.style.transform = "rotate(-45deg)";
    wrap.appendChild(icon);
    return wrap;
  }

  const shape = makeDiv("tbl-symbol__badge", {
    position: "absolute",
    inset: "0",
    background: badgeBg,
    borderRadius: badgeBorderRadius(symbol.badge),
  });
  wrap.appendChild(shape);
  const icon = renderSymbolSvg(symbol.id, { size: Math.round(size * 0.56), color: iconColor });
  icon.style.position = "relative";
  wrap.appendChild(icon);
  return wrap;
}

/** 심볼이 없을 때 이름 첫 글자를 배지 안에 넣어 로고처럼 보여 준다 */
export function renderInitialBadge(
  name: string,
  tokens: PaletteTokens,
  fontPair: FontPairId,
  sizePx: number,
): HTMLElement {
  const size = Math.max(12, Math.round(sizePx));
  const wrap = makeDiv("tbl-symbol tbl-symbol--initial", {
    width: `${size}px`,
    height: `${size}px`,
    position: "relative",
    display: "grid",
    placeItems: "center",
    flex: "none",
  });
  const bg = tokens.primary;
  const color = pickReadableColor(
    bg,
    [tokens.accent, tokens.background, tokens.text, tokens.secondary],
    tokens.accent === bg ? tokens.background : tokens.accent,
    4.5,
  );
  const shape = makeDiv("tbl-symbol__badge", {
    position: "absolute",
    inset: "0",
    background: bg,
    borderRadius: "50%",
  });
  wrap.appendChild(shape);
  const letter = document.createElement("span");
  letter.textContent = [...name.trim()][0] ?? "?";
  letter.style.position = "relative";
  letter.style.fontFamily = titleFontStack(fontPair);
  letter.style.fontSize = `${Math.round(size * 0.46)}px`;
  letter.style.lineHeight = "1";
  letter.style.color = color;
  wrap.appendChild(letter);
  return wrap;
}

/** 로고의 "심볼만" 모드·포스터 상단 장식: 심볼(또는 첫 글자 배지)을 크게 그린다 */
export function renderSymbolHero(
  project: BrandProject,
  tokens: PaletteTokens,
  options: { sizePx: number; behindHex: string },
): HTMLElement {
  if (project.symbol.id !== "none") {
    return renderSymbolBadge(project.symbol, tokens, options);
  }
  return renderInitialBadge(project.name, tokens, project.fontPair, options.sizePx);
}

export type RenderMarkOptions = {
  layout?: LayoutId;
  titleBase: number;
  titleMin: number;
  titleMaxWidth: number;
  titleMaxLines?: number;
  titleColor?: string;
  sloganBase?: number;
  sloganMin?: number;
  sloganMaxWidth?: number;
  sloganMaxLines?: number;
  sloganColor?: string;
  showSlogan?: boolean;
  align?: "left" | "center";
  /** 심볼 전체(배지 포함) 크기. 없으면 제목 크기로 계산한다 */
  symbolPx?: number;
  /** 심볼이 놓이는 배경색 (배지가 없을 때 아이콘 색 대비 기준) */
  behindHex: string;
  /** 이름 대신 다른 글자를 그릴 때 (예: 후보 미리보기) */
  nameOverride?: string;
  gapPx?: number;
  className?: string;
};

export type MarkRenderResult = {
  el: HTMLElement;
  overflow: boolean;
  fontSize: number;
  symbolPx: number;
};

function makeTextLines(
  lines: string[],
  options: {
    fontFamily: string;
    fontSize: number;
    lineHeight: number;
    color: string;
    weight?: number;
    align: "left" | "center";
    className: string;
  },
): HTMLElement {
  const box = makeDiv(options.className, {
    display: "flex",
    flexDirection: "column",
    alignItems: options.align === "center" ? "center" : "flex-start",
    textAlign: options.align,
    fontFamily: options.fontFamily,
    fontSize: `${options.fontSize}px`,
    lineHeight: String(options.lineHeight),
    color: options.color,
    fontWeight: String(options.weight ?? 400),
    minWidth: "0",
  });
  for (const line of lines) {
    const row = document.createElement("span");
    row.className = `${options.className}-line`;
    row.textContent = line;
    row.style.display = "block";
    row.style.whiteSpace = "nowrap";
    box.appendChild(row);
  }
  return box;
}

/**
 * 워드마크(심볼 + 이름 + 슬로건)를 그린다. 템플릿 렌더러들이 함께 쓴다.
 * opts.titleMaxWidth는 글자 영역에 쓸 수 있는 너비다(심볼 자리 제외).
 */
export function renderMark(
  project: BrandProject,
  tokens: PaletteTokens,
  options: RenderMarkOptions,
): MarkRenderResult {
  const layout = options.layout ?? project.layout;
  const align = options.align ?? (layout === "stacked" ? "center" : "left");
  const titleColor = options.titleColor ?? tokens.text;
  const sloganColor = options.sloganColor ?? titleColor;
  const titleFamily = titleFontStack(project.fontPair);
  const bodyFamily = bodyFontStack(project.fontPair);
  const gap = options.gapPx ?? Math.round(options.titleBase * 0.32);

  const name = options.nameOverride ?? project.name;
  const fit = fitText(name, {
    maxWidth: options.titleMaxWidth,
    maxLines: options.titleMaxLines ?? 1,
    baseSize: options.titleBase,
    minSize: options.titleMin,
    fontFamily: titleFamily,
    fontWeight: 400,
  });

  const showSymbol = layout !== "wordmarkOnly" && project.symbol.id !== "none";
  const symbolPx = showSymbol
    ? Math.round(
        options.symbolPx ??
          options.titleBase * 1.18 * SYMBOL_SIZE_FACTOR[project.symbol.size],
      )
    : 0;

  const el = makeDiv(options.className ? `tbl-mark ${options.className}` : "tbl-mark", {
    display: "flex",
    flexDirection: layout === "stacked" ? "column" : "row",
    alignItems: "center",
    justifyContent: align === "center" && layout !== "stacked" ? "center" : "flex-start",
    gap: `${layout === "stacked" ? Math.round(gap * 0.6) : gap}px`,
    textAlign: align,
    maxWidth: "100%",
  });

  const textColumn = makeDiv("tbl-mark__text", {
    display: "flex",
    flexDirection: "column",
    alignItems: align === "center" || layout === "stacked" ? "center" : "flex-start",
    gap: `${Math.round(gap * 0.22)}px`,
    minWidth: "0",
  });

  if (showSymbol) {
    const symbol = renderSymbolBadge(project.symbol, tokens, {
      sizePx: symbolPx,
      behindHex: options.behindHex,
    });
    el.appendChild(symbol);
  }

  textColumn.appendChild(
    makeTextLines(fit.lines, {
      fontFamily: titleFamily,
      fontSize: fit.fontSize,
      lineHeight: 1.12,
      color: titleColor,
      align: align === "center" || layout === "stacked" ? "center" : "left",
      className: "tbl-mark__name",
    }),
  );

  let sloganOverflow = false;
  const slogan = project.slogan.trim();
  if (options.showSlogan && slogan) {
    const sloganFit = fitText(slogan, {
      maxWidth: options.sloganMaxWidth ?? options.titleMaxWidth,
      maxLines: options.sloganMaxLines ?? 1,
      baseSize: options.sloganBase ?? Math.max(14, Math.round(options.titleBase * 0.34)),
      minSize: options.sloganMin ?? Math.max(11, Math.round((options.sloganBase ?? 28) * 0.6)),
      fontFamily: bodyFamily,
      fontWeight: 400,
    });
    sloganOverflow = sloganFit.overflow;
    textColumn.appendChild(
      makeTextLines(sloganFit.lines, {
        fontFamily: bodyFamily,
        fontSize: sloganFit.fontSize,
        lineHeight: 1.3,
        color: sloganColor,
        align: align === "center" || layout === "stacked" ? "center" : "left",
        className: "tbl-mark__slogan",
      }),
    );
  }

  el.appendChild(textColumn);

  return {
    el,
    overflow: fit.overflow || sloganOverflow,
    fontSize: fit.fontSize,
    symbolPx,
  };
}

/** 홈 카드용 작은 로고 썸네일 */
export function renderBrandThumbnail(project: BrandProject, sizePx = 92): HTMLElement {
  const tokens = effectiveTokens(project);
  const thumb = makeDiv("tbl-thumb", {
    width: `${sizePx}px`,
    height: `${sizePx}px`,
    borderRadius: "18px",
    position: "relative",
    overflow: "hidden",
    flex: "none",
    background: tokens.background,
    display: "grid",
    placeItems: "center",
    boxSizing: "border-box",
  });
  Object.assign(thumb.style, patternBackground(project.backgroundPattern, tokens.primary, { scale: 0.6, strength: 0.8 }));
  const heroSize = Math.round(sizePx * 0.56);
  if (project.symbol.id !== "none") {
    thumb.appendChild(renderSymbolBadge(project.symbol, tokens, { sizePx: heroSize, behindHex: tokens.background }));
  } else {
    thumb.appendChild(renderInitialBadge(project.name, tokens, project.fontPair, heroSize));
  }
  const bar = makeDiv("tbl-thumb__bar", {
    position: "absolute",
    left: "0",
    right: "0",
    bottom: "0",
    height: "8px",
    display: "flex",
  });
  for (const [color, flex] of [
    [tokens.primary, "5"],
    [tokens.secondary, "3"],
    [tokens.accent, "2"],
  ] as const) {
    const seg = makeDiv("", { background: color, flex });
    bar.appendChild(seg);
  }
  thumb.appendChild(bar);
  return thumb;
}

/** 미리보기의 스크린리더 요약 문장 */
export function previewSummary(project: BrandProject, template: TemplateId): string {
  const tokens = effectiveTokens(project);
  const ratio = formatRatio(contrastRatio(tokens.text, tokens.background));
  const name = project.name.trim() || L("이름 없음", "Untitled");
  const slogan = project.slogan.trim();
  switch (template) {
    case "sign":
      return L(
        `간판 미리보기: ${name}${slogan ? `, ${slogan}` : ""}, 대비 ${ratio}`,
        `Sign preview: ${name}${slogan ? `, ${slogan}` : ""}, contrast ${ratio}`,
      );
    case "logo":
      return L(
        `로고 카드 미리보기: ${name}${project.logoMode === "symbolOnly" ? " 심볼" : ""}, 대비 ${ratio}`,
        `Logo card preview: ${name}${project.logoMode === "symbolOnly" ? " symbol" : ""}, contrast ${ratio}`,
      );
    case "menu":
      return L(
        `메뉴판 미리보기: ${name}, 메뉴 ${project.menuItems.length}개, 대비 ${ratio}`,
        `Menu preview: ${name}, ${project.menuItems.length} menu items, contrast ${ratio}`,
      );
    case "poster":
      return L(
        `포스터 미리보기: ${project.poster.eventTitle.trim() || "제목 없음"}, ${name}, 대비 ${ratio}`,
        `Poster preview: ${project.poster.eventTitle.trim() || "Untitled"}, ${name}, contrast ${ratio}`,
      );
    case "guide":
      return L(
        `브랜드 가이드 카드 미리보기: ${name}, 대비 ${ratio}`,
        `Brand guide card preview: ${name}, contrast ${ratio}`,
      );
    default:
      return L(`미리보기: ${name}, 대비 ${ratio}`, `Preview: ${name}, contrast ${ratio}`);
  }
}

/** 심볼 색 토큰의 실제 색 (UI 설명용) */
export function tokenColor(tokens: PaletteTokens, token: SymbolColorToken): string {
  return tokens[token];
}
