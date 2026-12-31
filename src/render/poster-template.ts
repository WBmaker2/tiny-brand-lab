import { pickReadableColor } from "../domain/contrast";
import { isValidPosterLink, posterScheduleLines } from "../domain/templates";
import type { BrandProject, PaletteTokens } from "../domain/types";
import { L } from "../i18n/lang";
import { createAccentBar, createTemplateRoot, fitTextBlock } from "./base";
import {
  bodyFontStack,
  makeDiv,
  renderInitialBadge,
  renderSymbolBadge,
  titleFontStack,
} from "./brand-mark";
import { hexToRgba, patternBackground } from "./patterns";
import { renderQrSvg } from "./qr";
import type { TemplateRenderResult } from "./types";

/**
 * 포스터 템플릿 (A4 세로, 794×1123).
 * 행사/전시 제목(필수), 한 줄 소개·날짜·시간·장소(비면 숨김), 프로그램(시간표), QR 코드.
 * 배치 변형 2종(가운데 정렬/위쪽 띠).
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
    if (overflow) {
      warnings.push(
        L(
          `${what}이(가) 길어 일부가 잘렸어요. 조금 짧게 줄여 주세요.`,
          `${what} is too long and was cut off. Please make it a little shorter.`,
        ),
      );
    }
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

function posterInfoRows(project: BrandProject): Array<[string, string]> {
  return (
    [
      [L("날짜", "Date"), project.poster.date.trim()],
      [L("시간", "Time"), project.poster.time.trim()],
      [L("장소", "Location"), project.poster.place.trim()],
    ] as Array<[string, string]>
  ).filter(([, value]) => value.length > 0);
}

function createInfoRows(
  project: BrandProject,
  tokens: PaletteTokens,
  align: "left" | "center",
  maxWidth: number,
  pushOverflow: PushOverflow,
  baseSize = 25,
  minSize = 14,
): HTMLElement | null {
  const rows = posterInfoRows(project);
  if (rows.length === 0) return null;

  const info = makeDiv("tbl-poster__info", {
    display: "flex",
    flexDirection: "column",
    alignItems: align === "center" ? "center" : "flex-start",
    gap: rows.length > 2 ? "7px" : "10px",
    width: "100%",
    boxSizing: "border-box",
  });
  const textWidth = maxWidth - 22;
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
      baseSize,
      minSize,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.3,
      align: "left",
    });
    pushOverflow(block.overflow, L(`${label} 정보`, `${label} info`));
    row.appendChild(block.el);
    row.setAttribute("aria-label", `${label}: ${value}`);
    info.appendChild(row);
  }
  return info;
}

function createScheduleBlock(
  project: BrandProject,
  tokens: PaletteTokens,
  options: { align: "left" | "center"; maxWidth: number; baseSize: number; minSize: number; rowGap: number },
  pushOverflow: PushOverflow,
): HTMLElement | null {
  const lines = posterScheduleLines(project.poster.schedule);
  if (lines.length === 0) return null;
  const align = options.align;
  const box = makeDiv("tbl-poster__schedule", {
    display: "flex",
    flexDirection: "column",
    alignItems: align === "center" ? "center" : "flex-start",
    gap: "2px",
    maxWidth: `${options.maxWidth}px`,
    width: "100%",
    flex: "none",
  });
  const label = fitTextBlock(L("프로그램", "Program"), {
    maxWidth: options.maxWidth,
    maxLines: 1,
    baseSize: options.baseSize,
    minSize: options.minSize,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.3,
    align,
    className: "tbl-poster__schedule-label",
  });
  box.appendChild(label.el);
  const list = makeDiv("tbl-poster__schedule-list", {
    display: "flex",
    flexDirection: "column",
    alignItems: align === "center" ? "center" : "flex-start",
    gap: `${options.rowGap}px`,
    width: "100%",
  });
  const lineWidth = options.maxWidth - 20;
  for (const line of lines) {
    const row = makeDiv("tbl-poster__schedule-row", {
      display: "flex",
      alignItems: "flex-start",
      gap: "8px",
      maxWidth: `${options.maxWidth}px`,
    });
    const dot = makeDiv("", {
      width: "8px",
      height: "8px",
      borderRadius: "2px",
      background: tokens.accent,
      flex: "none",
      marginTop: `${Math.round(options.baseSize * 0.42)}px`,
    });
    const block = fitTextBlock(line, {
      maxWidth: lineWidth,
      maxLines: 1,
      baseSize: options.baseSize - 2,
      minSize: Math.max(11, options.minSize - 2),
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.35,
      align: "left",
    });
    pushOverflow(block.overflow, L("프로그램 줄", "Program line"));
    row.append(dot, block.el);
    list.appendChild(row);
  }
  box.appendChild(list);
  return box;
}

function createQrBlock(
  project: BrandProject,
  tokens: PaletteTokens,
  sizePx: number,
): HTMLElement | null {
  const link = project.poster.link.trim();
  if (!link || !isValidPosterLink(link)) return null;
  const qr = renderQrSvg(link, sizePx);
  if (!qr) return null;
  const wrap = makeDiv("tbl-poster__qr", {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    flex: "none",
  });
  const box = makeDiv("tbl-poster__qr-box", {
    background: "#ffffff",
    padding: "10px",
    borderRadius: "14px",
    border: `2px solid ${hexToRgba(tokens.text, 0.16)}`,
    boxSizing: "border-box",
    lineHeight: "0",
  });
  box.appendChild(qr);
  const caption = document.createElement("span");
  caption.textContent = L("QR로 더 보기", "Scan QR for more");
  Object.assign(caption.style, {
    fontFamily: bodyFontStack(project.fontPair),
    fontSize: "14px",
    lineHeight: "1.3",
    color: tokens.text,
    whiteSpace: "nowrap",
  });
  wrap.append(box, caption);
  return wrap;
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
    padding: "50px 58px 42px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
  });

  // 브랜드 심볼 + 이름 + 슬로건
  const heroSize = project.symbol.id !== "none" ? 124 : 98;
  const hero =
    project.symbol.id !== "none"
      ? renderSymbolBadge(project.symbol, tokens, { sizePx: heroSize, behindHex: tokens.background })
      : renderInitialBadge(project.name, tokens, project.fontPair, heroSize);
  content.appendChild(hero);

  const nameBlock = fitTextBlock(project.name.trim() || L("브랜드 이름", "Brand name"), {
    maxWidth: 640,
    maxLines: 1,
    baseSize: 40,
    minSize: 22,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.15,
    align: "center",
    className: "tbl-poster__brand",
  });
  Object.assign(nameBlock.el.style, { marginTop: "12px" });
  pushOverflow(nameBlock.overflow, L("브랜드 이름", "Brand name"));
  content.appendChild(nameBlock.el);

  const slogan = project.slogan.trim();
  if (slogan) {
    const sloganBlock = fitTextBlock(slogan, {
      maxWidth: 620,
      maxLines: 1,
      baseSize: 21,
      minSize: 13,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.35,
      align: "center",
      className: "tbl-poster__slogan",
    });
    Object.assign(sloganBlock.el.style, { marginTop: "3px" });
    pushOverflow(sloganBlock.overflow, L("슬로건", "Slogan"));
    content.appendChild(sloganBlock.el);
  }

  const divider = makeDiv("tbl-poster__divider", {
    width: "72px",
    height: "8px",
    borderRadius: "4px",
    background: tokens.accent,
    marginTop: "20px",
    flex: "none",
  });
  content.appendChild(divider);

  // 행사 제목
  const title = project.poster.eventTitle.trim();
  const titleBlock = fitTextBlock(title || L("행사 제목", "Event title"), {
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
  Object.assign(titleBlock.el.style, { marginTop: "20px" });
  pushOverflow(titleBlock.overflow, L("행사 제목", "Event title"));
  content.appendChild(titleBlock.el);

  // 한 줄 소개
  const intro = project.poster.intro.trim();
  if (intro) {
    const introBlock = fitTextBlock(intro, {
      maxWidth: 656,
      maxLines: 3,
      baseSize: 24,
      minSize: 16,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.42,
      align: "center",
      className: "tbl-poster__intro",
    });
    Object.assign(introBlock.el.style, { marginTop: "12px" });
    pushOverflow(introBlock.overflow, L("한 줄 소개", "Intro"));
    content.appendChild(introBlock.el);
  }

  // 프로그램(시간표)
  const schedule = createScheduleBlock(
    project,
    tokens,
    { align: "center", maxWidth: 656, baseSize: 22, minSize: 14, rowGap: 1 },
    pushOverflow,
  );
  if (schedule) {
    schedule.style.marginTop = "12px";
    content.appendChild(schedule);
  }

  content.appendChild(makeDiv("tbl-poster__spacer", { flex: "1 1 auto", minHeight: "12px" }));

  // 정보 + QR 코드
  const qr = createQrBlock(project, tokens, 96);
  const infoWidth = qr ? 520 : 640;
  const info = createInfoRows(project, tokens, qr ? "left" : "center", infoWidth, pushOverflow);
  if (info && qr) {
    const row = makeDiv("tbl-poster__bottom", {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "16px",
      width: "100%",
      boxSizing: "border-box",
    });
    info.style.flex = "0 1 auto";
    info.style.width = "auto";
    row.append(info, qr);
    content.appendChild(row);
  } else if (info) {
    content.appendChild(info);
  } else if (qr) {
    content.appendChild(qr);
  }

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
    patternBackground(
      project.backgroundPattern,
      bandFg === "#ffffff" || bandFg === "#111111" ? bandFg : tokens.background,
      { scale: 1.25, strength: 1 },
    ),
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
  const nameBlock = fitTextBlock(project.name.trim() || L("브랜드 이름", "Brand name"), {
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
  pushOverflow(nameBlock.overflow, L("브랜드 이름", "Brand name"));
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
    pushOverflow(sloganBlock.overflow, L("슬로건", "Slogan"));
    textCol.appendChild(sloganBlock.el);
  }
  band.appendChild(textCol);
  el.appendChild(band);

  // 본문
  const body = makeDiv("tbl-poster__body", {
    flex: "1 1 auto",
    minHeight: "0",
    boxSizing: "border-box",
    padding: "30px 56px 40px",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
  });

  const title = project.poster.eventTitle.trim();
  const titleBlock = fitTextBlock(title || L("행사 제목", "Event title"), {
    maxWidth: 682,
    maxLines: 2,
    baseSize: 68,
    minSize: 32,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.1,
    align: "left",
    className: "tbl-poster__title",
  });
  pushOverflow(titleBlock.overflow, L("행사 제목", "Event title"));
  body.appendChild(titleBlock.el);

  const intro = project.poster.intro.trim();
  if (intro) {
    const introBlock = fitTextBlock(intro, {
      maxWidth: 682,
      maxLines: 3,
      baseSize: 23,
      minSize: 15,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.42,
      align: "left",
      className: "tbl-poster__intro",
    });
    Object.assign(introBlock.el.style, { marginTop: "10px" });
    pushOverflow(introBlock.overflow, L("한 줄 소개", "Intro"));
    body.appendChild(introBlock.el);
  }

  const schedule = createScheduleBlock(
    project,
    tokens,
    { align: "left", maxWidth: 682, baseSize: 20, minSize: 13, rowGap: 2 },
    pushOverflow,
  );
  if (schedule) {
    schedule.style.marginTop = "10px";
    body.appendChild(schedule);
  }

  body.appendChild(makeDiv("tbl-poster__spacer", { flex: "1 1 auto", minHeight: "10px" }));

  const qr = createQrBlock(project, tokens, 108);
  const info = createInfoRows(project, tokens, "left", 682, pushOverflow, 23, 14);
  if (info) {
    const card = makeDiv("tbl-poster__info-card", {
      width: "100%",
      boxSizing: "border-box",
      padding: "14px 18px",
      borderRadius: "18px",
      background: hexToRgba(tokens.primary, 0.12),
      border: `2px solid ${hexToRgba(tokens.primary, 0.35)}`,
    });
    card.appendChild(info);
    if (qr) {
      const row = makeDiv("tbl-poster__bottom", {
        display: "flex",
        alignItems: "center",
        gap: "16px",
        width: "100%",
      });
      card.style.flex = "1 1 auto";
      card.style.minWidth = "0";
      row.append(card, qr);
      body.appendChild(row);
    } else {
      body.appendChild(card);
    }
  } else if (qr) {
    body.appendChild(qr);
  }

  el.appendChild(body);
}
