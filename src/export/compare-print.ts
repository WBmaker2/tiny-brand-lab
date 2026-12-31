import { loadFontPair, waitForFontsReady } from "../app/fonts";
import type { BrandProject } from "../domain/types";
import { L } from "../i18n/lang";
import { fitTextBlock } from "../render/base";
import { bodyFontStack, makeDiv, titleFontStack } from "../render/brand-mark";
import { renderCompareTile } from "../render/compare-tile";
import { printSheet } from "./print";

const TILE_GAP = 14;
const TILE_WIDTH = Math.floor((794 - 96 - TILE_GAP) / 2); // 342

/** 모둠 비교 보드 인쇄 시트 (A4 세로 1장, 2×2 타일) */
export function renderCompareSheet(projects: BrandProject[]): HTMLElement {
  const list = projects.slice(0, 4);
  const firstFont = list[0]?.fontPair ?? "clean";
  const page = makeDiv("tbl-sheet-print tbl-compare-sheet", {
    width: "794px",
    height: "1123px",
    background: "#fffdf7",
    color: "#2b2d42",
    padding: "42px 48px 32px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    fontFamily: bodyFontStack(firstFont),
    position: "relative",
    overflow: "hidden",
  });
  page.style.printColorAdjust = "exact";

  const kicker = document.createElement("span");
  kicker.textContent = L("브랜드 간판 연구소 · 모둠 비교 보드", "Tiny Brand Lab · Group Comparison Board");
  Object.assign(kicker.style, { fontSize: "13px", fontWeight: "700", color: "#7a5310" });
  const heading = fitTextBlock(L("우리 모둠 브랜드 비교", "Our Group's Brand Comparison"), {
    maxWidth: 690,
    maxLines: 1,
    baseSize: 34,
    minSize: 20,
    fontFamily: titleFontStack(firstFont),
    color: "#2b2d42",
    lineHeight: 1.18,
  });
  const lead = document.createElement("p");
  lead.textContent = L(
    "간판·팔레트·폰트·슬로건을 나란히 놓고 어떤 느낌이 다른지 이야기해 보세요. 같은 키워드로 분위기만 바꾸면 차이가 더 잘 보여요.",
    "Line up the signs, palettes, fonts, and slogans side by side and talk about how they feel different. Change only the mood with the same keywords to see the difference even more clearly.",
  );
  Object.assign(lead.style, { margin: "0 0 4px", fontSize: "14px", lineHeight: "1.5", color: "#55586c" });
  page.append(kicker, heading.el, lead);

  const grid = makeDiv("tbl-compare-sheet__grid", {
    display: "flex",
    flexWrap: "wrap",
    gap: `${TILE_GAP}px`,
    alignContent: "flex-start",
    flex: "1 1 auto",
    minHeight: "0",
  });
  for (const project of list) {
    grid.appendChild(renderCompareTile(project, TILE_WIDTH));
  }
  page.appendChild(grid);

  const note = document.createElement("p");
  note.textContent = L(
    "이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요. · 브랜드 간판 연구소",
    "Name candidates are just ideas. Before using one, always check for conflicts with an official trademark search and verify the business name and domain. · Tiny Brand Lab",
  );
  Object.assign(note.style, { margin: "0", fontSize: "12px", lineHeight: "1.45", color: "#55586c" });
  page.appendChild(note);
  return page;
}

export async function printCompareSheet(projects: BrandProject[]): Promise<void> {
  for (const pair of new Set(projects.map((project) => project.fontPair))) {
    await loadFontPair(pair);
  }
  await waitForFontsReady();
  printSheet(renderCompareSheet(projects), "compare");
}
