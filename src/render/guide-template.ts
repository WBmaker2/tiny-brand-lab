import { getFontPair } from "../data/fonts";
import { PALETTE_TOKEN_LABELS, PALETTE_TOKEN_ORDER } from "../data/palettes";
import { pickReadableColor } from "../domain/contrast";
import { formatRatio } from "../domain/contrast";
import { contrastRatio } from "../domain/contrast";
import type { BrandProject, PaletteTokens } from "../domain/types";
import { L } from "../i18n/lang";
import { createAccentBar, createTemplateRoot, fitTextBlock } from "./base";
import {
  bodyFontStack,
  makeDiv,
  renderMark,
  SYMBOL_SIZE_FACTOR,
  titleFontStack,
} from "./brand-mark";
import { hexToRgba } from "./patterns";
import type { TemplateRenderResult } from "./types";

function sectionLabel(text: string, tokens: PaletteTokens, fontPair: BrandProject["fontPair"]): HTMLElement {
  const row = makeDiv("tbl-guide__label", {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "8px",
    flex: "none",
  });
  const bar = makeDiv("", {
    width: "5px",
    height: "16px",
    borderRadius: "3px",
    background: tokens.accent,
    flex: "none",
  });
  const label = document.createElement("span");
  label.textContent = text;
  Object.assign(label.style, {
    fontFamily: titleFontStack(fontPair),
    fontSize: "16px",
    lineHeight: "1.2",
    color: tokens.text,
  });
  row.append(bar, label);
  return row;
}

/**
 * 브랜드 가이드 카드 (A4 세로, 794×1123, 인쇄 전용).
 * 로고 2종(가로형·세로형), 팔레트 5색+hex, 폰트 이름·견본, 슬로건, 사용 팁 3개, 라이선스·면책.
 */
export function renderGuideTemplate(project: BrandProject): TemplateRenderResult {
  const { el, tokens, meta } = createTemplateRoot(project, "guide", {
    patternScale: 1.0,
    patternStrength: 0.45,
  });
  const warnings: string[] = [];
  const pushOverflow = (overflow: boolean, what: string) => {
    if (overflow) {
      warnings.push(L(`${what}이(가) 길어 일부가 잘렸어요.`, `${what} is too long and was cut off.`));
    }
  };
  const pair = getFontPair(project.fontPair);
  const padX = 52;
  const innerWidth = meta.width - padX * 2; // 690

  const content = makeDiv("tbl-guide__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    padding: `42px ${padX}px 34px`,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
  });

  // ── 머리말 ──────────────────────────────────────────────
  const name = project.name.trim() || L("브랜드 이름", "Brand name");
  const header = makeDiv("tbl-guide__header", { display: "flex", flexDirection: "column", flex: "none" });
  const heading = fitTextBlock(L(`${name} · 브랜드 가이드`, `${name} · Brand Guide`), {
    maxWidth: innerWidth,
    maxLines: 1,
    baseSize: 38,
    minSize: 22,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.15,
    align: "left",
    className: "tbl-guide__title",
  });
  pushOverflow(heading.overflow, L("가이드 제목", "Guide title"));
  header.appendChild(heading.el);
  const bar = createAccentBar(tokens, 6, 3);
  Object.assign(bar.style, { marginTop: "12px" });
  header.appendChild(bar);
  content.appendChild(header);

  // ── 로고 2종 ───────────────────────────────────────────
  const logoRow = makeDiv("tbl-guide__logos", {
    display: "flex",
    gap: "16px",
    marginTop: "18px",
    flex: "none",
  });
  const boxWidth = Math.floor((innerWidth - 16) / 2); // 337
  const boxHeight = 204;
  const boxPadX = 14;
  const boxInner = boxWidth - boxPadX * 2 - 4; // 305

  const makeLogoBox = (
    layout: "horizontal" | "stacked",
    labelText: string,
  ): HTMLElement => {
    const box = makeDiv(`tbl-guide__logo-box tbl-guide__logo-box--${layout}`, {
      position: "relative",
      width: `${boxWidth}px`,
      height: `${boxHeight}px`,
      boxSizing: "border-box",
      border: `2px solid ${hexToRgba(tokens.text, 0.14)}`,
      borderRadius: "18px",
      background: tokens.background,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      flex: "none",
    });
    const tag = document.createElement("span");
    tag.textContent = labelText;
    Object.assign(tag.style, {
      position: "absolute",
      top: "10px",
      left: "12px",
      padding: "4px 9px",
      borderRadius: "999px",
      background: hexToRgba(tokens.primary, 0.18),
      color: tokens.text,
      fontFamily: bodyFontStack(project.fontPair),
      fontSize: "12.5px",
      lineHeight: "1.2",
      whiteSpace: "nowrap",
    });
    box.appendChild(tag);

    const showSymbol = project.symbol.id !== "none";
    const titleBase = layout === "horizontal" ? 42 : 40;
    const symbolPx = showSymbol
      ? Math.round(titleBase * 1.12 * SYMBOL_SIZE_FACTOR[project.symbol.size])
      : 0;
    const gap = layout === "horizontal" ? 12 : 8;
    const titleMaxWidth =
      layout === "horizontal" && showSymbol ? boxInner - symbolPx - gap : boxInner;
    const mark = renderMark(project, tokens, {
      layout,
      titleBase,
      titleMin: 15,
      titleMaxWidth,
      titleMaxLines: 1,
      titleColor: tokens.text,
      showSlogan: false,
      align: layout === "horizontal" ? "left" : "center",
      behindHex: tokens.background,
      symbolPx,
      gapPx: gap,
      className: "tbl-guide__logo-mark",
    });
    pushOverflow(mark.overflow, L(`${labelText} 이름`, `${labelText} name`));
    const stage = makeDiv("", {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      padding: "26px 10px 8px",
      boxSizing: "border-box",
    });
    stage.appendChild(mark.el);
    box.appendChild(stage);
    return box;
  };

  logoRow.append(
    makeLogoBox("horizontal", L("가로형 로고", "Horizontal logo")),
    makeLogoBox("stacked", L("세로형 로고", "Stacked logo")),
  );
  content.appendChild(logoRow);

  // ── 슬로건 ──────────────────────────────────────────────
  const sloganSection = makeDiv("tbl-guide__section", { marginTop: "16px", flex: "none" });
  sloganSection.appendChild(sectionLabel(L("슬로건", "Slogan"), tokens, project.fontPair));
  const slogan =
    project.slogan.trim() ||
    L(
      "아직 슬로건이 없어요. 브랜드 설정에서 슬로건을 넣어 보세요.",
      "No slogan yet. Add one in the brand settings.",
    );
  const sloganBlock = fitTextBlock(slogan, {
    maxWidth: innerWidth,
    maxLines: 1,
    baseSize: 22,
    minSize: 13,
    fontFamily: bodyFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.35,
  });
  pushOverflow(sloganBlock.overflow, L("슬로건", "Slogan"));
  sloganSection.appendChild(sloganBlock.el);
  const remember = project.story.remember.trim();
  if (remember) {
    const rememberBlock = fitTextBlock(
      L(`기억할 한 가지: ${remember}`, `One thing to remember: ${remember}`),
      {
      maxWidth: innerWidth,
      maxLines: 2,
      baseSize: 18,
      minSize: 12,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.35,
    });
    pushOverflow(rememberBlock.overflow, L("기억할 한 가지", "One thing to remember"));
    Object.assign(rememberBlock.el.style, { marginTop: "4px" });
    sloganSection.appendChild(rememberBlock.el);
  }
  content.appendChild(sloganSection);

  // ── 팔레트 5색 + hex ────────────────────────────────────
  const paletteSection = makeDiv("tbl-guide__section", { marginTop: "14px", flex: "none" });
  paletteSection.appendChild(sectionLabel(L("팔레트", "Palette"), tokens, project.fontPair));
  const swatches = makeDiv("tbl-guide__swatches", {
    display: "grid",
    gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
    gap: "10px",
  });
  for (const tokenName of PALETTE_TOKEN_ORDER) {
    const hex = tokens[tokenName];
    const cell = makeDiv("tbl-guide__swatch", { display: "flex", flexDirection: "column", gap: "5px", minWidth: "0" });
    const chip = makeDiv("", {
      height: "52px",
      borderRadius: "12px",
      background: hex,
      border: `1.5px solid ${hexToRgba(tokens.text, 0.16)}`,
      boxSizing: "border-box",
    });
    const hexText = document.createElement("span");
    hexText.textContent = hex;
    Object.assign(hexText.style, {
      fontFamily: bodyFontStack(project.fontPair),
      fontSize: "16px",
      lineHeight: "1.2",
      color: tokens.text,
      letterSpacing: "0.01em",
    });
    const label = document.createElement("span");
    label.textContent = PALETTE_TOKEN_LABELS[tokenName];
    Object.assign(label.style, {
      fontFamily: bodyFontStack(project.fontPair),
      fontSize: "12.5px",
      lineHeight: "1.2",
      color: tokens.text,
    });
    cell.append(chip, hexText, label);
    swatches.appendChild(cell);
  }
  paletteSection.appendChild(swatches);
  const ratioText = document.createElement("p");
  const textRatio = contrastRatio(tokens.text, tokens.background);
  ratioText.textContent = L(
    `글자색과 배경색 대비 ${formatRatio(textRatio)} (기준 4.5:1 ${textRatio >= 4.5 ? "통과" : "미달"})`,
    `Text/background contrast ${formatRatio(textRatio)} (target 4.5:1 ${textRatio >= 4.5 ? "Pass" : "Fail"})`,
  );
  Object.assign(ratioText.style, {
    margin: "8px 0 0",
    fontSize: "13px",
    lineHeight: "1.3",
    color: tokens.text,
    fontFamily: bodyFontStack(project.fontPair),
  });
  paletteSection.appendChild(ratioText);
  content.appendChild(paletteSection);

  // ── 폰트 ────────────────────────────────────────────────
  const fontSection = makeDiv("tbl-guide__section", { marginTop: "14px", flex: "none" });
  fontSection.appendChild(sectionLabel(L("폰트", "Fonts"), tokens, project.fontPair));
  const fontInfo = document.createElement("p");
  fontInfo.textContent = L(
    `제목 ${pair.titleFamily} · 본문 ${pair.bodyFamily} (OFL)`,
    `Title ${pair.titleFamily} · Body ${pair.bodyFamily} (OFL)`,
  );
  Object.assign(fontInfo.style, {
    margin: "0 0 8px",
    fontSize: "17px",
    lineHeight: "1.3",
    color: tokens.text,
    fontFamily: bodyFontStack(project.fontPair),
  });
  fontSection.appendChild(fontInfo);

  const fontBox = makeDiv("tbl-guide__font-box", {
    border: `1.5px solid ${hexToRgba(tokens.text, 0.14)}`,
    borderRadius: "14px",
    padding: "10px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "3px",
    boxSizing: "border-box",
  });
  const titleSample = fitTextBlock(
    L(`“${name}” 제목 글자 가나다라마바사`, `“${name}” Title sample ABCDEFG`),
    {
    maxWidth: innerWidth - 34,
    maxLines: 1,
    baseSize: 25,
    minSize: 14,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.25,
  });
  pushOverflow(titleSample.overflow, L("제목 글자 견본", "Title font sample"));
  const bodySample = fitTextBlock(
    L("한입, 구름처럼 가벼운 팝콘 123 ABC", "One bite, cloud-light popcorn 123 ABC"),
    {
    maxWidth: innerWidth - 34,
    maxLines: 1,
    baseSize: 17,
    minSize: 11,
    fontFamily: bodyFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.35,
  });
  fontBox.append(titleSample.el, bodySample.el);
  fontSection.appendChild(fontBox);
  content.appendChild(fontSection);

  // ── 사용 팁 ─────────────────────────────────────────────
  const tipsSection = makeDiv("tbl-guide__section", { marginTop: "14px", flex: "none" });
  tipsSection.appendChild(sectionLabel(L("사용 팁", "Usage tips"), tokens, project.fontPair));
  const tips = [
    L("로고 둘레에 심볼 크기만큼 여백을 둬요.", "Leave clear space around the logo equal to the symbol size."),
    L("글자와 배경 대비 4.5:1 이상을 지켜요.", "Keep text-to-background contrast at 4.5:1 or higher."),
    L("대표색 한 가지를 중심으로 써요.", "Build around one main brand color."),
  ];
  const tipList = makeDiv("tbl-guide__tips", { display: "flex", flexDirection: "column", gap: "6px" });
  const tipDotColor = pickReadableColor(
    tokens.accent,
    [tokens.background, tokens.text, "#ffffff", "#111111"],
    tokens.background,
    4.5,
  );
  tips.forEach((tip, index) => {
    const row = makeDiv("tbl-guide__tip", { display: "flex", alignItems: "center", gap: "10px" });
    const num = document.createElement("span");
    num.textContent = String(index + 1);
    Object.assign(num.style, {
      width: "24px",
      height: "24px",
      borderRadius: "50%",
      background: tokens.accent,
      color: tipDotColor,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: titleFontStack(project.fontPair),
      fontSize: "14px",
      lineHeight: "1",
      flex: "none",
    });
    const text = document.createElement("span");
    text.textContent = tip;
    Object.assign(text.style, {
      fontFamily: bodyFontStack(project.fontPair),
      fontSize: "17px",
      lineHeight: "1.35",
      color: tokens.text,
    });
    row.append(num, text);
    tipList.appendChild(row);
  });
  tipsSection.appendChild(tipList);
  content.appendChild(tipsSection);

  const spacer = makeDiv("tbl-guide__spacer", { flex: "1 1 auto", minHeight: "14px" });
  content.appendChild(spacer);

  // ── 라이선스·면책 ───────────────────────────────────────
  const footer = makeDiv("tbl-guide__footer", {
    borderTop: `1.5px solid ${hexToRgba(tokens.text, 0.16)}`,
    paddingTop: "11px",
    display: "flex",
    flexDirection: "column",
    gap: "3px",
    flex: "none",
  });
  for (const line of [
    L(
      "폰트 라이선스: OFL(Open Font License) · 아이콘·패턴·팔레트: 자체 제작",
      "Font license: OFL (Open Font License) · Icons, patterns, palettes: made in-house",
    ),
    L(
      "※ 이름 사용 전 공식 상표 검색으로 중복을 꼭 확인하세요. 이 이름은 아이디어용이에요.",
      "※ Before using a name, always check for conflicts in an official trademark search. This name is just an idea.",
    ),
  ]) {
    const p = document.createElement("p");
    p.textContent = line;
    Object.assign(p.style, {
      margin: "0",
      fontFamily: bodyFontStack(project.fontPair),
      fontSize: "13.5px",
      lineHeight: "1.4",
      color: tokens.text,
    });
    footer.appendChild(p);
  }
  content.appendChild(footer);

  el.appendChild(content);
  return { el, overflow: warnings.length > 0, warnings };
}
