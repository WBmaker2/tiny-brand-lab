import { pickReadableColor } from "../domain/contrast";
import type { BrandProject, PaletteTokens } from "../domain/types";
import { createAccentBar, createTemplateRoot, fitTextBlock } from "./base";
import {
  bodyFontStack,
  makeDiv,
  renderInitialBadge,
  renderSymbolBadge,
  titleFontStack,
} from "./brand-mark";
import { hexToRgba, patternBackground } from "./patterns";
import type { TemplateRenderResult } from "./types";

/**
 * 포스터 템플릿 (A4 세로, 794×1123).
 * 행사/전시 제목(필수), 한 줄 소개·날짜·시간·장소(비면 숨김), 배치 변형 2종(가운데 정렬/위쪽 띠).
 */
export function renderPosterTemplate(project: BrandProject): TemplateRenderResult {
  const { el, tokens } = createTemplateRoot(project, "poster", {
    patternScale: 1.05,
    patternStrength: 0.7,
  });
  const warnings: string[] = [];
  const overflowFlags: boolean[] = [];
  const pushOverflow = (overflow: boolean, what: string) => {
    overflowFlags.push(overflow);
    if (overflow) warnings.push(`${what}이(가) 길어 일부가 잘렸어요. 조금 짧게 줄여 주세요.`);
  };

  if (project.posterLayout === "split") {
    renderSplitPoster(el, project, tokens, pushOverflow);
  } else {
    renderCenterPoster(el, project, tokens, pushOverflow);
  }

  const bar = createAccentBar(tokens, 18);
  Object.assign(bar.style, { position: "absolute", left: "0", right: "0", bottom: "0" });
  el.appendChild(bar);

  return { el, overflow: overflowFlags.some(Boolean), warnings };
}

type PushOverflow = (overflow: boolean, what: string) => void;

function createInfoRows(
  project: BrandProject,
  tokens: PaletteTokens,
  align: "left" | "center",
  maxWidth: number,
  pushOverflow: PushOverflow,
): HTMLElement | null {
  const rows: Array<[string, string]> = [
    ["날짜", project.poster.date.trim()],
    ["시간", project.poster.time.trim()],
    ["장소", project.poster.place.trim()],
  ].filter(([, value]) => value.length > 0) as Array<[string, string]>;
  if (rows.length === 0) return null;

  const info = makeDiv("tbl-poster__info", {
    display: "flex",
    flexDirection: "column",
    alignItems: align === "center" ? "center" : "flex-start",
    gap: "10px",
    width: "100%",
    boxSizing: "border-box",
  });
  const textWidth = maxWidth - 24;
  for (const [label, value] of rows) {
    const row = makeDiv("tbl-poster__info-row", {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      maxWidth: `${maxWidth}px`,
    });
    const dot = makeDiv("tbl-poster__info-dot", {
      width: "11px",
      height: "11px",
      borderRadius: "3px",
      background: tokens.accent,
      flex: "none",
    });
    row.appendChild(dot);
    const block = fitTextBlock(value, {
      maxWidth: textWidth,
      maxLines: 1,
      baseSize: 25,
      minSize: 14,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.3,
      align: "left",
    });
    pushOverflow(block.overflow, `${label} 정보`);
    row.appendChild(block.el);
    row.setAttribute("aria-label", `${label}: ${value}`);
    info.appendChild(row);
  }
  return info;
}

function renderCenterPoster(
  el: HTMLElement,
  project: BrandProject,
  tokens: PaletteTokens,
  pushOverflow: PushOverflow,
): void {
  const content = makeDiv("tbl-poster__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    padding: "54px 58px 46px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  });

  // 브랜드 심볼 + 이름 + 슬로건
  const heroSize = project.symbol.id !== "none" ? 132 : 104;
  const hero =
    project.symbol.id !== "none"
      ? renderSymbolBadge(project.symbol, tokens, { sizePx: heroSize, behindHex: tokens.background })
      : renderInitialBadge(project.name, tokens, project.fontPair, heroSize);
  content.appendChild(hero);

  const nameBlock = fitTextBlock(project.name.trim() || "브랜드 이름", {
    maxWidth: 640,
    maxLines: 1,
    baseSize: 42,
    minSize: 22,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.15,
    align: "center",
    className: "tbl-poster__brand",
  });
  Object.assign(nameBlock.el.style, { marginTop: "14px" });
  pushOverflow(nameBlock.overflow, "브랜드 이름");
  content.appendChild(nameBlock.el);

  const slogan = project.slogan.trim();
  if (slogan) {
    const sloganBlock = fitTextBlock(slogan, {
      maxWidth: 620,
      maxLines: 1,
      baseSize: 22,
      minSize: 13,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.35,
      align: "center",
      className: "tbl-poster__slogan",
    });
    Object.assign(sloganBlock.el.style, { marginTop: "4px" });
    pushOverflow(sloganBlock.overflow, "슬로건");
    content.appendChild(sloganBlock.el);
  }

  const divider = makeDiv("tbl-poster__divider", {
    width: "72px",
    height: "8px",
    borderRadius: "4px",
    background: tokens.accent,
    marginTop: "24px",
    flex: "none",
  });
  content.appendChild(divider);

  // 행사 제목
  const title = project.poster.eventTitle.trim();
  const titleBlock = fitTextBlock(title || "행사 제목", {
    maxWidth: 656,
    maxLines: 2,
    baseSize: 76,
    minSize: 34,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.12,
    align: "center",
    className: "tbl-poster__title",
  });
  Object.assign(titleBlock.el.style, { marginTop: "24px" });
  pushOverflow(titleBlock.overflow, "행사 제목");
  content.appendChild(titleBlock.el);

  // 한 줄 소개
  const intro = project.poster.intro.trim();
  if (intro) {
    const introBlock = fitTextBlock(intro, {
      maxWidth: 656,
      maxLines: 3,
      baseSize: 25,
      minSize: 16,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.45,
      align: "center",
      className: "tbl-poster__intro",
    });
    Object.assign(introBlock.el.style, { marginTop: "16px" });
    pushOverflow(introBlock.overflow, "한 줄 소개");
    content.appendChild(introBlock.el);
  }

  const spacer = makeDiv("tbl-poster__spacer", { flex: "1 1 auto", minHeight: "16px" });
  content.appendChild(spacer);

  const info = createInfoRows(project, tokens, "center", 640, pushOverflow);
  if (info) content.appendChild(info);

  el.appendChild(content);
}

function renderSplitPoster(
  el: HTMLElement,
  project: BrandProject,
  tokens: PaletteTokens,
  pushOverflow: PushOverflow,
): void {
  // 위쪽 띠: 대표색 배경 + 띠 위에서 읽히는 글자색
  const bandFg = pickReadableColor(
    tokens.primary,
    [tokens.background, tokens.text, "#ffffff", "#111111"],
    tokens.background,
    4.5,
  );
  const band = makeDiv("tbl-poster__band", {
    position: "relative",
    height: "372px",
    flex: "none",
    boxSizing: "border-box",
    padding: "44px 48px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "28px",
    background: tokens.primary,
    color: bandFg,
    overflow: "hidden",
  });
  Object.assign(
    band.style,
    patternBackground(project.backgroundPattern, bandFg === "#ffffff" || bandFg === "#111111" ? bandFg : tokens.background, {
      scale: 1.25,
      strength: 1,
    }),
  );

  const bandTokens: PaletteTokens = { ...tokens, primary: bandFg, secondary: tokens.background };
  const heroSize = project.symbol.id !== "none" ? 164 : 128;
  const hero =
    project.symbol.id !== "none"
      ? renderSymbolBadge(project.symbol, bandTokens, { sizePx: heroSize, behindHex: tokens.primary })
      : renderInitialBadge(project.name, bandTokens, project.fontPair, heroSize);
  band.appendChild(hero);

  const textCol = makeDiv("tbl-poster__band-text", {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "6px",
    minWidth: "0",
  });
  const nameBlock = fitTextBlock(project.name.trim() || "브랜드 이름", {
    maxWidth: 360,
    maxLines: 2,
    baseSize: 52,
    minSize: 24,
    fontFamily: titleFontStack(project.fontPair),
    color: bandFg,
    lineHeight: 1.14,
    align: "left",
    className: "tbl-poster__brand",
  });
  pushOverflow(nameBlock.overflow, "브랜드 이름");
  textCol.appendChild(nameBlock.el);

  const slogan = project.slogan.trim();
  if (slogan) {
    const sloganBlock = fitTextBlock(slogan, {
      maxWidth: 360,
      maxLines: 2,
      baseSize: 22,
      minSize: 13,
      fontFamily: bodyFontStack(project.fontPair),
      color: bandFg,
      lineHeight: 1.38,
      align: "left",
      className: "tbl-poster__slogan",
    });
    pushOverflow(sloganBlock.overflow, "슬로건");
    textCol.appendChild(sloganBlock.el);
  }
  band.appendChild(textCol);
  el.appendChild(band);

  // 본문
  const body = makeDiv("tbl-poster__body", {
    flex: "1 1 auto",
    minHeight: "0",
    boxSizing: "border-box",
    padding: "34px 56px 44px",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
  });

  const title = project.poster.eventTitle.trim();
  const titleBlock = fitTextBlock(title || "행사 제목", {
    maxWidth: 682,
    maxLines: 2,
    baseSize: 68,
    minSize: 32,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.12,
    align: "left",
    className: "tbl-poster__title",
  });
  pushOverflow(titleBlock.overflow, "행사 제목");
  body.appendChild(titleBlock.el);

  const intro = project.poster.intro.trim();
  if (intro) {
    const introBlock = fitTextBlock(intro, {
      maxWidth: 682,
      maxLines: 3,
      baseSize: 24,
      minSize: 15,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.45,
      align: "left",
      className: "tbl-poster__intro",
    });
    Object.assign(introBlock.el.style, { marginTop: "14px" });
    pushOverflow(introBlock.overflow, "한 줄 소개");
    body.appendChild(introBlock.el);
  }

  const spacer = makeDiv("tbl-poster__spacer", { flex: "1 1 auto", minHeight: "14px" });
  body.appendChild(spacer);

  const info = createInfoRows(project, tokens, "left", 682, pushOverflow);
  if (info) {
    const card = makeDiv("tbl-poster__info-card", {
      width: "100%",
      boxSizing: "border-box",
      padding: "18px 22px",
      borderRadius: "20px",
      background: hexToRgba(tokens.primary, 0.12),
      border: `2px solid ${hexToRgba(tokens.primary, 0.35)}`,
    });
    card.appendChild(info);
    body.appendChild(card);
  }

  el.appendChild(body);
}
