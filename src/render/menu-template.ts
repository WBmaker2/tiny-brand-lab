import { formatPrice } from "../domain/brand";
import { contrastRatio, pickReadableColor } from "../domain/contrast";
import { MENU_MAX_ITEMS, MENU_MIN_ITEMS } from "../domain/templates";
import type { BrandProject, MenuItem, PaletteTokens } from "../domain/types";
import { L } from "../i18n/lang";
import { createAccentBar, createTemplateRoot, fitTextBlock } from "./base";
import { bodyFontStack, makeDiv, renderMark, SYMBOL_SIZE_FACTOR, titleFontStack } from "./brand-mark";
import { hexToRgba } from "./patterns";
import type { TemplateRenderResult } from "./types";

export function badgeColors(tokens: PaletteTokens): { bg: string; fg: string } {
  // 배지 글자는 작은 본문이라 4.5:1 이상을 요구한다
  const preferred = contrastRatio(tokens.background, tokens.accent) >= 4.5 ? tokens.background : tokens.text;
  return {
    bg: tokens.accent,
    fg: pickReadableColor(
      tokens.accent,
      [preferred, tokens.background, tokens.text, "#ffffff", "#111111"],
      preferred,
      4.5,
    ),
  };
}

function badgeLabel(badge: string): string {
  if (badge === "추천") return L("추천", "Pick");
  if (badge === "인기") return L("인기", "Hot");
  return badge;
}

function priceText(price: string): string {
  const formatted = formatPrice(price);
  if (formatted === "문의") return L("문의", "Ask us");
  const won = formatted.match(/^([\d,]+)원$/);
  if (won) return L(formatted, `₩${won[1]}`);
  return formatted;
}

function createBadgePill(badge: string, tokens: PaletteTokens, project: BrandProject, small: boolean): HTMLElement {
  const { bg, fg } = badgeColors(tokens);
  const pill = document.createElement("span");
  pill.className = "tbl-badge-pill";
  pill.textContent = badgeLabel(badge);
  Object.assign(pill.style, {
    display: "inline-block",
    flex: "none",
    background: bg,
    color: fg,
    fontFamily: titleFontStack(project.fontPair),
    fontSize: small ? "14px" : "16px",
    lineHeight: "1.2",
    padding: small ? "3px 8px" : "4px 10px",
    borderRadius: "999px",
    whiteSpace: "nowrap",
  });
  return pill;
}

function renderCategoryHeading(
  text: string,
  tokens: PaletteTokens,
  project: BrandProject,
  compact: boolean,
): HTMLElement {
  const row = makeDiv("tbl-menu__category", {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    margin: compact ? "6px 4px 0" : "10px 4px 2px",
    flex: "none",
  });
  const bar = makeDiv("", {
    width: "5px",
    height: compact ? "14px" : "18px",
    borderRadius: "3px",
    background: tokens.accent,
    flex: "none",
  });
  const label = document.createElement("span");
  label.textContent = text;
  Object.assign(label.style, {
    fontFamily: titleFontStack(project.fontPair),
    fontSize: compact ? "15px" : "18px",
    lineHeight: "1.2",
    color: tokens.text,
  });
  row.append(bar, label);
  return row;
}

type RowOptions = {
  compact: boolean;
  hideBottomBorder: boolean;
  label: string;
};

/**
 * 메뉴판 템플릿 (A4 세로, 794×1123).
 * 머리말(심볼·이름·슬로건) + 메뉴 3~8개 + 하단 안내문.
 * 배치 3종: 목록형(classic)·카드형(cards)·대표 메뉴 강조(feature).
 * 분류(category)가 이어지는 항목은 목록형·강조형에서 머리글로 묶어 보여 준다.
 */
export function renderMenuTemplate(project: BrandProject): TemplateRenderResult {
  const { el, tokens, meta } = createTemplateRoot(project, "menu", {
    patternScale: 0.95,
    patternStrength: 0.65,
  });
  const warnings: string[] = [];
  const padX = 56;
  const innerWidth = meta.width - padX * 2;
  const items = project.menuItems.slice(0, MENU_MAX_ITEMS);
  const count = items.length;

  const content = makeDiv("tbl-menu__content", {
    position: "absolute",
    inset: "0",
    boxSizing: "border-box",
    padding: `50px ${padX}px 40px`,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
  });

  // ── 머리말 ──────────────────────────────────────────────
  const header = makeDiv("tbl-menu__header", { display: "flex", flexDirection: "column" });
  const titleBase = 60;
  const showSymbol = project.symbol.id !== "none";
  const symbolPx = showSymbol
    ? Math.round(titleBase * 1.16 * SYMBOL_SIZE_FACTOR[project.symbol.size])
    : 0;
  const gap = 24;
  const titleMaxWidth = innerWidth - (showSymbol ? symbolPx + gap : 0);
  const mark = renderMark(project, tokens, {
    layout: "horizontal",
    titleBase,
    titleMin: 27,
    titleMaxWidth,
    titleMaxLines: 1,
    titleColor: tokens.text,
    sloganBase: 23,
    sloganMin: 14,
    sloganMaxWidth: titleMaxWidth,
    sloganMaxLines: 1,
    sloganColor: tokens.text,
    showSlogan: true,
    align: "left",
    behindHex: tokens.background,
    symbolPx,
    gapPx: gap,
    className: "tbl-menu__mark",
  });
  if (mark.overflow) {
    warnings.push(
      L(
        "이름이나 슬로건이 길어 일부가 잘렸어요. 조금 짧게 줄여 주세요.",
        "The name or slogan is too long, so part of it was cut off. Please make it a little shorter.",
      ),
    );
  }
  header.appendChild(mark.el);
  const headerBar = createAccentBar(tokens, 6, 3);
  Object.assign(headerBar.style, { margin: "18px 0 20px" });
  header.appendChild(headerBar);
  content.appendChild(header);

  // ── 메뉴 목록 ───────────────────────────────────────────
  const itemsArea = makeDiv("tbl-menu__items", {
    flex: "1 1 auto",
    minHeight: "0",
    display: "flex",
    flexDirection: "column",
  });

  if (count === 0) {
    const empty = makeDiv("tbl-menu__empty", {
      flex: "1 1 auto",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      border: `2px dashed ${hexToRgba(tokens.text, 0.3)}`,
      borderRadius: "18px",
      padding: "32px",
      textAlign: "center",
      boxSizing: "border-box",
    });
    const line1 = document.createElement("p");
    line1.textContent = L("메뉴를 아직 넣지 않았어요", "No menu items yet");
    Object.assign(line1.style, {
      margin: "0",
      fontFamily: titleFontStack(project.fontPair),
      fontSize: "28px",
      color: tokens.text,
    });
    const line2 = document.createElement("p");
    line2.textContent = L(
      `오른쪽 ‘메뉴’에서 메뉴를 ${MENU_MIN_ITEMS}개 이상 추가해 주세요.`,
      `Add at least ${MENU_MIN_ITEMS} menu items in the “Menu” panel on the right.`,
    );
    Object.assign(line2.style, { margin: "0", fontSize: "18px", color: tokens.text, lineHeight: "1.4" });
    empty.append(line1, line2);
    itemsArea.appendChild(empty);
  } else if (project.menuLayout === "cards") {
    renderCards(items, project, tokens, innerWidth, itemsArea, warnings);
  } else if (project.menuLayout === "feature") {
    renderFeature(items, project, tokens, innerWidth, itemsArea, warnings);
  } else {
    renderClassic(items, project, tokens, innerWidth, itemsArea, warnings);
  }
  content.appendChild(itemsArea);

  // 메뉴가 3개 미만이면 미리보기 안내 (저장·인쇄는 checkExport에서 막는다)
  if (count < MENU_MIN_ITEMS) {
    const notice = document.createElement("div");
    notice.className = "tbl-menu__notice";
    notice.textContent = L(
      `메뉴를 ${MENU_MIN_ITEMS}개 이상 채우면 인쇄·저장할 수 있어요. (지금 ${count}개)`,
      `Add at least ${MENU_MIN_ITEMS} menu items to print or save. (${count} now)`,
    );
    Object.assign(notice.style, {
      marginTop: "10px",
      padding: "8px 12px",
      border: `2px dashed ${tokens.accent}`,
      borderRadius: "10px",
      fontSize: "15px",
      lineHeight: "1.3",
      color: tokens.text,
      textAlign: "center",
      background: hexToRgba(tokens.background, 0.72),
      flex: "none",
    });
    content.appendChild(notice);
  }

  // ── 하단 안내문 ─────────────────────────────────────────
  const note = project.menuNote.trim();
  if (note) {
    const footer = makeDiv("tbl-menu__note", {
      marginTop: "14px",
      paddingTop: "12px",
      borderTop: `1.5px solid ${hexToRgba(tokens.text, 0.16)}`,
      display: "flex",
      justifyContent: "center",
      flex: "none",
    });
    const noteBlock = fitTextBlock(note, {
      maxWidth: innerWidth,
      maxLines: 1,
      baseSize: 17,
      minSize: 12,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.35,
      align: "center",
    });
    if (noteBlock.overflow) {
      warnings.push(
        L(
          "하단 안내문이 길어 일부가 잘렸어요.",
          "The footer note is too long, so part of it was cut off.",
        ),
      );
    }
    footer.appendChild(noteBlock.el);
    content.appendChild(footer);
  }

  el.appendChild(content);
  return { el, overflow: warnings.length > 0, warnings };
}

// ── 목록형 ────────────────────────────────────────────────
function renderClassic(
  items: MenuItem[],
  project: BrandProject,
  tokens: PaletteTokens,
  innerWidth: number,
  container: HTMLElement,
  warnings: string[],
): void {
  const compact = items.length >= 7;
  let previousCategory = "";
  items.forEach((item, index) => {
    const category = item.category.trim();
    if (category && category !== previousCategory) {
      container.appendChild(renderCategoryHeading(category, tokens, project, compact));
    }
    previousCategory = category;
    container.appendChild(
      renderClassicRow(item, index, project, tokens, innerWidth, warnings, {
        compact,
        hideBottomBorder: index === items.length - 1,
        label: L(`메뉴 ${index + 1}`, `Menu ${index + 1}`),
      }),
    );
  });
}

// ── 대표 메뉴 강조형 ──────────────────────────────────────
function renderFeature(
  items: MenuItem[],
  project: BrandProject,
  tokens: PaletteTokens,
  innerWidth: number,
  container: HTMLElement,
  warnings: string[],
): void {
  const compact = items.length >= 7;
  const hero = items[0];
  container.appendChild(renderHero(hero, project, tokens, innerWidth, warnings));
  let previousCategory = hero.category.trim();
  const rest = items.slice(1);
  rest.forEach((item, offset) => {
    const index = offset + 1;
    const category = item.category.trim();
    if (category && category !== previousCategory) {
      container.appendChild(renderCategoryHeading(category, tokens, project, true));
    }
    previousCategory = category;
    container.appendChild(
      renderClassicRow(item, index, project, tokens, innerWidth, warnings, {
        compact,
        hideBottomBorder: offset === rest.length - 1,
        label: L(`메뉴 ${index + 1}`, `Menu ${index + 1}`),
      }),
    );
  });
}

function renderHero(
  item: MenuItem,
  project: BrandProject,
  tokens: PaletteTokens,
  innerWidth: number,
  warnings: string[],
): HTMLElement {
  const hero = makeDiv("tbl-menu__hero", {
    flex: "none",
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    boxSizing: "border-box",
    padding: "14px 20px 16px",
    marginBottom: "6px",
    borderRadius: "20px",
    background: hexToRgba(tokens.primary, 0.16),
    border: `2px solid ${hexToRgba(tokens.primary, 0.45)}`,
    maxHeight: "190px",
    overflow: "hidden",
  });
  const innerWidthHero = innerWidth - 44 - 4;

  const topRow = makeDiv("tbl-menu__hero-top", { display: "flex", alignItems: "center", gap: "8px" });
  const label = document.createElement("span");
  label.className = "tbl-menu__hero-label";
  label.textContent = L("대표 메뉴", "Featured");
  Object.assign(label.style, {
    display: "inline-block",
    padding: "3px 10px",
    borderRadius: "999px",
    background: hexToRgba(tokens.primary, 0.24),
    color: tokens.text,
    fontFamily: titleFontStack(project.fontPair),
    fontSize: "14px",
    lineHeight: "1.2",
    whiteSpace: "nowrap",
  });
  topRow.appendChild(label);
  const badgeText = item.badge === "추천" || item.badge === "인기" ? item.badge : "";
  if (badgeText) topRow.appendChild(createBadgePill(badgeText, tokens, project, true));
  hero.appendChild(topRow);

  const mainRow = makeDiv("tbl-menu__hero-main", {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: "10px",
  });
  const nameBlock = fitTextBlock(item.name.trim() || L("대표 메뉴", "Featured item"), {
    maxWidth: innerWidthHero - 138 - (badgeText ? 0 : 0),
    maxLines: 1,
    baseSize: 42,
    minSize: 20,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.15,
  });
  if (nameBlock.overflow) {
    warnings.push(
      L("대표 메뉴 이름이 길어 잘렸어요.", "The featured item name is too long and was cut off."),
    );
  }
  const price = document.createElement("span");
  price.className = "tbl-menu__price tbl-menu__hero-price";
  price.textContent = priceText(item.price);
  Object.assign(price.style, {
    flex: "none",
    fontFamily: titleFontStack(project.fontPair),
    fontSize: "34px",
    lineHeight: "1.15",
    color: tokens.text,
    whiteSpace: "nowrap",
  });
  mainRow.append(nameBlock.el, price);
  hero.appendChild(mainRow);

  const desc = item.description.trim();
  if (desc) {
    const descBlock = fitTextBlock(desc, {
      maxWidth: innerWidthHero,
      maxLines: 1,
      baseSize: 22,
      minSize: 14,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.3,
    });
    if (descBlock.overflow) {
      warnings.push(
        L("대표 메뉴 설명이 길어 잘렸어요.", "The featured item description is too long and was cut off."),
      );
    }
    hero.appendChild(descBlock.el);
  }
  return hero;
}

// ── 카드형 ────────────────────────────────────────────────
function renderCards(
  items: MenuItem[],
  project: BrandProject,
  tokens: PaletteTokens,
  innerWidth: number,
  container: HTMLElement,
  warnings: string[],
): void {
  const count = items.length;
  const dense = count >= 7;
  const gapPx = count >= 7 ? 12 : 14;
  const rows = Math.ceil(count / 2);
  const grid = makeDiv("tbl-menu__cards", {
    flex: "1 1 auto",
    minHeight: "0",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
    gap: `${gapPx}px`,
  });
  const cardPadX = dense ? 14 : 16;
  const cardPadY = dense ? 9 : 14;
  const cardInnerWidth = Math.floor((innerWidth - gapPx) / 2 - cardPadX * 2 - 4);

  items.forEach((item, index) => {
    const card = makeDiv("tbl-menu__card", {
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: dense ? "3px" : "5px",
      minHeight: "0",
      boxSizing: "border-box",
      padding: `${cardPadY}px ${cardPadX}px`,
      borderRadius: "16px",
      background: hexToRgba(tokens.primary, 0.13),
      border: `2px solid ${hexToRgba(tokens.primary, 0.35)}`,
      overflow: "hidden",
    });
    const top = makeDiv("", {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "8px",
    });
    const badgeText = item.badge === "추천" || item.badge === "인기" ? item.badge : "";
    const badge = badgeText ? createBadgePill(badgeText, tokens, project, true) : null;
    const nameBlock = fitTextBlock(item.name.trim() || L(`메뉴 ${index + 1}`, `Menu ${index + 1}`), {
      maxWidth: cardInnerWidth - (badge ? 52 : 0),
      maxLines: 2,
      baseSize: dense ? 23 : 27,
      minSize: 15,
      fontFamily: titleFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.16,
    });
    if (nameBlock.overflow) {
      warnings.push(
        L("메뉴 이름이 길어 카드 안에서 잘렸어요.", "The menu item name is too long and was cut off in the card."),
      );
    }
    top.appendChild(nameBlock.el);
    if (badge) top.appendChild(badge);
    card.appendChild(top);

    const price = document.createElement("div");
    price.textContent = priceText(item.price);
    Object.assign(price.style, {
      fontFamily: titleFontStack(project.fontPair),
      fontSize: dense ? "21px" : "24px",
      lineHeight: "1.2",
      color: tokens.text,
      whiteSpace: "nowrap",
    });
    card.appendChild(price);

    const desc = item.description.trim();
    if (desc) {
      const descBlock = fitTextBlock(desc, {
        maxWidth: cardInnerWidth,
        maxLines: 2,
        baseSize: dense ? 16 : 18,
        minSize: 11,
        fontFamily: bodyFontStack(project.fontPair),
        color: tokens.text,
        lineHeight: 1.3,
      });
      if (descBlock.overflow) {
        warnings.push(
          L(
            "메뉴 설명이 길어 카드 안에서 잘렸어요.",
            "The menu item description is too long and was cut off in the card.",
          ),
        );
      }
      card.appendChild(descBlock.el);
    }
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

// ── 목록 한 줄 (목록형·대표 메뉴 강조형의 나머지) ─────────
function renderClassicRow(
  item: MenuItem,
  index: number,
  project: BrandProject,
  tokens: PaletteTokens,
  innerWidth: number,
  warnings: string[],
  options: RowOptions,
): HTMLElement {
  const { compact, hideBottomBorder } = options;
  const row = makeDiv("tbl-menu__row", {
    flex: "1 1 0",
    minHeight: "0",
    maxHeight: compact ? "118px" : "150px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: compact ? "2px" : "4px",
    padding: "0 2px",
    borderBottom: hideBottomBorder ? "none" : `1.5px dashed ${hexToRgba(tokens.text, 0.2)}`,
    boxSizing: "border-box",
    overflow: "hidden",
  });
  const top = makeDiv("tbl-menu__row-top", {
    display: "flex",
    alignItems: "center",
    gap: compact ? "8px" : "10px",
  });
  const badgeText = item.badge === "추천" || item.badge === "인기" ? item.badge : "";
  const badge = badgeText ? createBadgePill(badgeText, tokens, project, compact) : null;
  const nameMaxWidth = innerWidth - (compact ? 138 : 150) - 22 - (badge ? (compact ? 58 : 66) : 0) - 14;
  const nameBlock = fitTextBlock(item.name.trim() || L(`메뉴 ${index + 1}`, `Menu ${index + 1}`), {
    maxWidth: nameMaxWidth,
    maxLines: 1,
    baseSize: compact ? 27 : 31,
    minSize: compact ? 16 : 18,
    fontFamily: titleFontStack(project.fontPair),
    color: tokens.text,
    lineHeight: 1.15,
  });
  if (nameBlock.overflow) {
    warnings.push(L("메뉴 이름이 길어 잘렸어요.", "The menu item name is too long and was cut off."));
  }
  top.appendChild(nameBlock.el);
  if (badge) top.appendChild(badge);

  const leader = makeDiv("tbl-menu__leader", {
    flex: "1 1 10px",
    minWidth: "10px",
    borderBottom: `2px dotted ${hexToRgba(tokens.text, 0.32)}`,
    marginBottom: "4px",
  });
  top.appendChild(leader);

  const price = document.createElement("span");
  price.className = "tbl-menu__price";
  price.textContent = priceText(item.price);
  Object.assign(price.style, {
    flex: "none",
    fontFamily: titleFontStack(project.fontPair),
    fontSize: compact ? "26px" : "29px",
    lineHeight: "1.15",
    color: tokens.text,
    whiteSpace: "nowrap",
  });
  top.appendChild(price);
  row.appendChild(top);

  const desc = item.description.trim();
  if (desc) {
    const descBlock = fitTextBlock(desc, {
      maxWidth: innerWidth - 16,
      maxLines: 1,
      baseSize: compact ? 18 : 20,
      minSize: compact ? 12 : 13,
      fontFamily: bodyFontStack(project.fontPair),
      color: tokens.text,
      lineHeight: 1.3,
    });
    if (descBlock.overflow) {
      warnings.push(
        L("메뉴 설명이 길어 잘렸어요.", "The menu item description is too long and was cut off."),
      );
    }
    row.appendChild(descBlock.el);
  }
  return row;
}
