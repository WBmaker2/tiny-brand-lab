import { isValidPosterLink, posterScheduleLines } from "../domain/templates";
import type { BrandProject } from "../domain/types";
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
import { renderQrSvg } from "./qr";
import type { TemplateRenderResult } from "./types";

/**
 * SNS 스토리 템플릿 (1080×1920, 9:16). PNG 전용.
 * 브랜드(심볼·이름·슬로건) + 행사 제목·소개·프로그램·날짜/시간/장소·QR 코드.
 * 포스터 입력(poster)을 그대로 사용한다.
 */
export function renderStoryTemplate(project: BrandProject): TemplateRenderResult {
  const { el, tokens, meta } = createTemplateRoot(project, "story", {
    patternScale: 1.9,
    patternStrength: 0.6,
  });
  const warnings: string[] = [];
  const pushOverflow = (overflow: boolean, what: string) => {
    if (overflow) {
      warnings.push(
        L(
          `${what}이(가) 길어 일부가 잘렸어요. 조금 짧게 줄여 주세요.`,
          `${what} is too long and was cut off. Please make it a little shorter.`,
        ),
      );
    }
  };
  const padX = 72;
  const innerWidth = meta.width - padX * 2; // 936

  const content = makeDiv("tbl-story__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    padding: `72px ${padX}px 96px`,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
  });

  // ── 브랜드 머리말 ───────────────────────────────────────
  const titleBase = 72;
  const showSymbol = project.symbol.id !== "none";
  const symbolPx = showSymbol
    ? Math.round(titleBase * 1.18 * SYMBOL_SIZE_FACTOR[project.symbol.size])
    : 0;
  const gap = 24;
  const titleMaxWidth = innerWidth - (showSymbol ? symbolPx + gap : 0);
  const mark = renderMark(project, tokens, {
    layout: "horizontal",
    titleBase,
    titleMin: 30,
    titleMaxWidth,
    titleMaxLines: 1,
    titleColor: tokens.text,
    sloganBase: 28,
    sloganMin: 15,
    sloganMaxWidth: titleMaxWidth,
    sloganMaxLines: 2,
    sloganColor: tokens.text,
    showSlogan: true,
    align: "left",
    behindHex: tokens.background,
    symbolPx,
    gapPx: gap,
    className: "tbl-story__mark",
  });
  pushOverflow(mark.overflow, L("이름이나 슬로건", "Name or slogan"));
  content.appendChild(mark.el);

  const divider = makeDiv("tbl-story__divider", {
    width: "120px",
    height: "10px",
    borderRadius: "5px",
    background: tokens.accent,
    marginTop: "26px",
    flex: "none",
  });
  content.appendChild(divider);

  // ── 행사 제목 ───────────────────────────────────────────
  const title = project.poster.eventTitle.trim();
  const titleBlock = fitTextBlock(title || L("행사 제목", "Event title"), {
    maxWidth: innerWidth,
    maxLines: 3,
    baseSize: 104,
    minSize: 42,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.12,
    align: "left",
    className: "tbl-story__title",
  });
  Object.assign(titleBlock.el.style, { marginTop: "28px" });
  pushOverflow(titleBlock.overflow, L("행사 제목", "Event title"));
  content.appendChild(titleBlock.el);

  // ── 한 줄 소개 ──────────────────────────────────────────
  const intro = project.poster.intro.trim();
  if (intro) {
    const introBlock = fitTextBlock(intro, {
      maxWidth: innerWidth,
      maxLines: 4,
      baseSize: 33,
      minSize: 19,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.45,
      align: "left",
      className: "tbl-story__intro",
    });
    Object.assign(introBlock.el.style, { marginTop: "20px" });
    pushOverflow(introBlock.overflow, L("한 줄 소개", "Intro"));
    content.appendChild(introBlock.el);
  }

  // ── 프로그램(시간표) ────────────────────────────────────
  const scheduleLines = posterScheduleLines(project.poster.schedule);
  if (scheduleLines.length > 0) {
    const scheduleBox = makeDiv("tbl-story__schedule", {
      marginTop: "24px",
      display: "flex",
      flexDirection: "column",
      gap: "4px",
      flex: "none",
    });
    const label = fitTextBlock(L("프로그램", "Program"), {
      maxWidth: 400,
      maxLines: 1,
      baseSize: 24,
      minSize: 16,
      fontFamily: titleFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.3,
      align: "left",
      className: "tbl-story__schedule-label",
    });
    scheduleBox.appendChild(label.el);
    for (const line of scheduleLines) {
      const row = makeDiv("tbl-story__schedule-row", {
        display: "flex",
        alignItems: "flex-start",
        gap: "10px",
      });
      const dot = makeDiv("", {
        width: "9px",
        height: "9px",
        borderRadius: "2px",
        background: tokens.accent,
        flex: "none",
        marginTop: "12px",
      });
      const text = fitTextBlock(line, {
        maxWidth: innerWidth - 22,
        maxLines: 1,
        baseSize: 27,
        minSize: 15,
        fontFamily: bodyFontStack(project.fontPair),
        color: tokens.text,
        lineHeight: 1.35,
        align: "left",
      });
      pushOverflow(text.overflow, L("프로그램 줄", "Program line"));
      row.append(dot, text.el);
      scheduleBox.appendChild(row);
    }
    content.appendChild(scheduleBox);
  }

  content.appendChild(makeDiv("tbl-story__spacer", { flex: "1 1 auto", minHeight: "20px" }));

  // ── 정보(날짜·시간·장소) + QR ───────────────────────────
  const infoRows: Array<[string, string]> = (
    [
      [L("날짜", "Date"), project.poster.date.trim()],
      [L("시간", "Time"), project.poster.time.trim()],
      [L("장소", "Location"), project.poster.place.trim()],
    ] as Array<[string, string]>
  ).filter(([, value]) => value.length > 0);

  const link = project.poster.link.trim();
  const qrSvg = link && isValidPosterLink(link) ? renderQrSvg(link, 188) : null;

  if (infoRows.length > 0 || qrSvg) {
    const bottom = makeDiv("tbl-story__bottom", {
      display: "flex",
      alignItems: "center",
      gap: "28px",
      flex: "none",
    });

    if (infoRows.length > 0) {
      const infoCol = makeDiv("tbl-story__info", {
        flex: "1 1 auto",
        minWidth: "0",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: "8px",
      });
      const maxTextWidth = qrSvg ? innerWidth - 236 - 28 - 22 : innerWidth - 22;
      for (const [label, value] of infoRows) {
        const row = makeDiv("tbl-story__info-row", {
          display: "flex",
          alignItems: "center",
          gap: "10px",
          maxWidth: `${innerWidth}px`,
        });
        const dot = makeDiv("", {
          width: "10px",
          height: "10px",
          borderRadius: "3px",
          background: tokens.accent,
          flex: "none",
        });
        const block = fitTextBlock(value, {
          maxWidth: maxTextWidth,
          maxLines: 1,
          baseSize: 28,
          minSize: 15,
          fontFamily: bodyFontStack(project.fontPair),
          color: tokens.text,
          lineHeight: 1.3,
          align: "left",
        });
        pushOverflow(block.overflow, L(`${label} 정보`, `${label} info`));
        row.append(dot, block.el);
        infoCol.appendChild(row);
      }
      bottom.appendChild(infoCol);
    }

    if (qrSvg) {
      const qrCol = makeDiv("tbl-story__qr", {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "6px",
        flex: "none",
      });
      const qrBox = makeDiv("tbl-story__qr-box", {
        background: "#ffffff",
        padding: "12px",
        borderRadius: "18px",
        border: `2px solid ${hexToRgba(tokens.text, 0.14)}`,
        boxSizing: "border-box",
        lineHeight: "0",
      });
      qrBox.appendChild(qrSvg);
      const caption = fitTextBlock(L("QR로 더 보기", "Scan QR for more"), {
        maxWidth: 220,
        maxLines: 1,
        baseSize: 19,
        minSize: 12,
        fontFamily: bodyFontStack(project.fontPair),
        color: tokens.text,
        lineHeight: 1.3,
        align: "center",
      });
      qrCol.append(qrBox, caption.el);
      bottom.appendChild(qrCol);
    }

    content.appendChild(bottom);
  }

  el.appendChild(content);
  const bar = createAccentBar(tokens, 22);
  Object.assign(bar.style, { position: "absolute", left: "0", right: "0", bottom: "0" });
  el.appendChild(bar);

  return { el, overflow: warnings.length > 0, warnings };
}
