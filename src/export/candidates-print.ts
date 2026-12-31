import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { TONE_LABELS } from "../data/naming";
import type { BrandDraft, NameCandidate, Tone } from "../domain/types";
import { L } from "../i18n/lang";
import { fitTextBlock } from "../render/base";
import { bodyFontStack, makeDiv, titleFontStack } from "../render/brand-mark";
import { printSheet } from "./print";

/** 후보 5개를 A4 한 장에 담은 비교 카드 (손들기 투표용). 794×1123px */
export function renderCandidatesSheet(
  names: NameCandidate[],
  draft: BrandDraft,
  title: string,
): HTMLElement {
  const pair = draft.tone as Tone;
  const titleFamily = titleFontStack(pair);
  const bodyFamily = bodyFontStack(pair);
  const page = makeDiv("tbl-sheet-print tbl-candidates-sheet", {
    width: "794px",
    height: "1123px",
    background: "#fff8e7",
    color: "#2b2d42",
    padding: "48px 54px 40px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    fontFamily: bodyFamily,
    position: "relative",
    overflow: "hidden",
  });
  page.style.printColorAdjust = "exact";

  // 머리말
  const bar = makeDiv("", {
    width: "64px",
    height: "8px",
    borderRadius: "4px",
    background: "#e76f51",
    flex: "none",
  });
  const heading = fitTextBlock(title, {
    maxWidth: 690,
    maxLines: 1,
    baseSize: 38,
    minSize: 22,
    fontFamily: titleFamily,
    color: "#2b2d42",
    lineHeight: 1.15,
    align: "left",
  });
  const sub = document.createElement("p");
  sub.textContent = L(
    `키워드 ‘${draft.keywords[0]}’ · ‘${draft.keywords[1]}’ / 분위기 ${TONE_LABELS[pair]} / 변형 ${draft.variant + 1} · 마음에 드는 이름에 ○표 하거나 손을 들어 보세요.`,
    `Keywords “${draft.keywords[0]}” · “${draft.keywords[1]}” / Mood ${TONE_LABELS[pair]} / Variant ${draft.variant + 1} · Circle your favorite name or raise your hand to vote.`,
  );
  Object.assign(sub.style, {
    margin: "0",
    fontSize: "16px",
    lineHeight: "1.45",
    color: "#2b2d42",
    fontFamily: bodyFamily,
  });
  page.append(bar, heading.el, sub);

  // 후보 5개
  names.slice(0, 5).forEach((candidate, index) => {
    const card = makeDiv("tbl-candidates-sheet__card", {
      flex: "1 1 0",
      minHeight: "0",
      display: "flex",
      alignItems: "center",
      gap: "18px",
      background: "#ffffff",
      border: "2px solid #e6d8bb",
      borderRadius: "20px",
      padding: "12px 20px",
      boxSizing: "border-box",
      overflow: "hidden",
    });
    const num = makeDiv("", {
      width: "46px",
      height: "46px",
      borderRadius: "50%",
      background: "#2b2d42",
      color: "#ffd166",
      display: "grid",
      placeItems: "center",
      fontFamily: titleFamily,
      fontSize: "22px",
      flex: "none",
    });
    num.textContent = String(index + 1);

    const textCol = makeDiv("", {
      flex: "1 1 auto",
      minWidth: "0",
      display: "flex",
      flexDirection: "column",
      gap: "3px",
    });
    const nameBlock = fitTextBlock(candidate.name, {
      maxWidth: 430,
      maxLines: 1,
      baseSize: 42,
      minSize: 20,
      fontFamily: titleFamily,
      color: "#2b2d42",
      lineHeight: 1.15,
    });
    const feel = fitTextBlock(candidate.feel, {
      maxWidth: 470,
      maxLines: 1,
      baseSize: 18,
      minSize: 12,
      fontFamily: bodyFamily,
      color: "#2b2d42",
      lineHeight: 1.3,
    });
    const reason = fitTextBlock(candidate.reason, {
      maxWidth: 470,
      maxLines: 1,
      baseSize: 14,
      minSize: 10,
      fontFamily: bodyFamily,
      color: "#55586c",
      lineHeight: 1.3,
    });
    textCol.append(nameBlock.el, feel.el, reason.el);

    const vote = makeDiv("", {
      width: "48px",
      height: "48px",
      borderRadius: "12px",
      border: "3px solid #2b2d42",
      flex: "none",
      boxSizing: "border-box",
    });
    vote.setAttribute("aria-hidden", "true");

    card.append(num, textCol, vote);
    page.appendChild(card);
  });

  const footer = document.createElement("p");
  footer.textContent = L(
    "이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요. · 브랜드 간판 연구소",
    "Name candidates are just ideas. Before using one, always check for conflicts with an official trademark search and verify the business name and domain. · Tiny Brand Lab",
  );
  Object.assign(footer.style, {
    margin: "0",
    fontSize: "13px",
    lineHeight: "1.4",
    color: "#55586c",
    fontFamily: bodyFamily,
  });
  page.appendChild(footer);
  return page;
}

export async function printCandidatesSheet(
  names: NameCandidate[],
  draft: BrandDraft,
  title: string,
): Promise<void> {
  await loadFontPair(draft.tone);
  await waitForFontsReady();
  printSheet(renderCandidatesSheet(names, draft, title), "candidates");
}
