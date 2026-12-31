import { getTemplate, type TemplateMeta } from "../domain/templates";
import { effectiveTokens } from "../domain/palette";
import type { BrandProject, PaletteTokens, TemplateId } from "../domain/types";
import { L } from "../i18n/lang";
import { bodyFontStack, makeDiv } from "./brand-mark";
import { fitText } from "./fit-text";
import { patternBackground } from "./patterns";

/** 템플릿 공통 뿌리: 크기·배경·글꼴·패턴을 고정한다 */
export function createTemplateRoot(
  project: BrandProject,
  template: TemplateId,
  options: { transparent?: boolean; patternScale?: number; patternStrength?: number } = {},
): { el: HTMLElement; tokens: PaletteTokens; meta: TemplateMeta } {
  const meta = getTemplate(template);
  const tokens = effectiveTokens(project);
  const el = makeDiv(`tbl-template tbl-template--${template}`, {
    width: `${meta.width}px`,
    height: `${meta.height}px`,
    position: "relative",
    overflow: "hidden",
    boxSizing: "border-box",
    flex: "none",
    background: options.transparent ? "transparent" : tokens.background,
    color: tokens.text,
    fontFamily: bodyFontStack(project.fontPair),
    textAlign: "left",
  });
  el.dataset.template = template;
  if (!options.transparent) {
    Object.assign(
      el.style,
      patternBackground(project.backgroundPattern, tokens.primary, {
        scale: options.patternScale ?? 1,
        strength: options.patternStrength ?? 0.8,
      }),
    );
  }
  return { el, tokens, meta };
}

/** 아래쪽 3색 띠 (대표색·보조색·포인트색) */
export function createAccentBar(tokens: PaletteTokens, heightPx: number, radius = 0): HTMLElement {
  const bar = makeDiv("tbl-accent-bar", {
    display: "flex",
    width: "100%",
    height: `${heightPx}px`,
    borderRadius: radius ? `${radius}px` : "0",
    overflow: "hidden",
    flex: "none",
  });
  for (const [color, flex] of [
    [tokens.primary, "5"],
    [tokens.secondary, "3"],
    [tokens.accent, "2"],
  ] as const) {
    bar.appendChild(makeDiv("", { background: color, flex }));
  }
  return bar;
}

export function warningForOverflow(what: string): string {
  return L(
    `${what}이(가) 너무 길어 일부가 잘렸어요. 조금 짧게 줄여 주세요.`,
    `${what} is too long, so part of it was cut off. Please make it a little shorter.`,
  );
}

export type FitBlockOptions = {
  maxWidth: number;
  maxLines: number;
  baseSize: number;
  minSize: number;
  fontFamily: string;
  color: string;
  lineHeight?: number;
  align?: "left" | "center" | "right";
  weight?: number;
  className?: string;
};

/** fitText 결과를 줄마다 nowrap span으로 그린다 */
export function fitTextBlock(
  text: string,
  options: FitBlockOptions,
): { el: HTMLElement; overflow: boolean; fontSize: number } {
  const fit = fitText(text, {
    maxWidth: options.maxWidth,
    maxLines: options.maxLines,
    baseSize: options.baseSize,
    minSize: options.minSize,
    fontFamily: options.fontFamily,
    fontWeight: options.weight ?? 400,
  });
  const box = makeDiv(options.className ?? "tbl-fit", {
    display: "flex",
    flexDirection: "column",
    alignItems:
      options.align === "center" ? "center" : options.align === "right" ? "flex-end" : "flex-start",
    textAlign: options.align ?? "left",
    fontFamily: options.fontFamily,
    fontSize: `${fit.fontSize}px`,
    lineHeight: String(options.lineHeight ?? 1.2),
    color: options.color,
    fontWeight: String(options.weight ?? 400),
    maxWidth: `${options.maxWidth}px`,
    minWidth: "0",
  });
  for (const line of fit.lines) {
    const row = document.createElement("span");
    row.className = "tbl-fit__line";
    row.textContent = line;
    row.style.display = "block";
    row.style.whiteSpace = "nowrap";
    box.appendChild(row);
  }
  return { el: box, overflow: fit.overflow, fontSize: fit.fontSize };
}
