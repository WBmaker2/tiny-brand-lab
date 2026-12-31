import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { getFontPair } from "../data/fonts";
import { getSymbolIcon } from "../data/icons";
import { TONE_LABELS } from "../data/naming";
import { PALETTE_TOKEN_LABELS, PALETTE_TOKEN_ORDER } from "../data/palettes";
import { USE_CASE_LABELS } from "../domain/brand";
import { effectiveTokens } from "../domain/palette";
import type { BrandProject } from "../domain/types";
import { localizedIconName } from "../i18n/content";
import { L } from "../i18n/lang";
import { fitTextBlock } from "../render/base";
import {
  bodyFontStack,
  makeDiv,
  titleFontStack,
} from "../render/brand-mark";
import { hexToRgba } from "../render/patterns";
import { printSheet } from "./print";

const TEXT = "#2b2d42";
const SOFT = "#55586c";
const LINE = "#e6d8bb";

function sectionTitle(text: string, titleFamily: string): HTMLElement {
  const row = makeDiv("", { display: "flex", alignItems: "center", gap: "8px", flex: "none" });
  const bar = makeDiv("", { width: "5px", height: "18px", borderRadius: "3px", background: "#e76f51", flex: "none" });
  const label = document.createElement("span");
  label.textContent = text;
  Object.assign(label.style, { fontFamily: titleFamily, fontSize: "19px", lineHeight: "1.25", color: TEXT });
  row.append(bar, label);
  return row;
}

function answerBox(text: string, bodyFamily: string, titleFamily: string): HTMLElement {
  const box = makeDiv("", {
    minHeight: "88px",
    border: `2px solid ${LINE}`,
    borderRadius: "14px",
    padding: "10px 14px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: "4px",
    background: "#ffffff",
    flex: "none",
  });
  if (text.trim()) {
    const block = fitTextBlock(text.trim(), {
      maxWidth: 636,
      maxLines: 3,
      baseSize: 19,
      minSize: 13,
      fontFamily: bodyFamily,
      color: TEXT,
      lineHeight: 1.5,
    });
    box.appendChild(block.el);
  } else {
    for (let i = 0; i < 3; i += 1) {
      box.appendChild(
        makeDiv("", {
          height: "22px",
          borderBottom: "1.5px dashed #c9b58c",
        }),
      );
    }
    const hint = document.createElement("span");
    hint.textContent = L("직접 써 보세요", "Write here");
    Object.assign(hint.style, { fontFamily: titleFamily, fontSize: "12px", color: SOFT, marginTop: "2px" });
    box.appendChild(hint);
  }
  return box;
}

/** 브랜드 기획서 워크시트 (A4 세로 1장, 794×1123px) */
export function renderWorksheetSheet(project: BrandProject): HTMLElement {
  const tokens = effectiveTokens(project);
  const pair = getFontPair(project.fontPair);
  const titleFamily = titleFontStack(project.fontPair);
  const bodyFamily = bodyFontStack(project.fontPair);
  const page = makeDiv("tbl-sheet-print tbl-worksheet", {
    width: "794px",
    height: "1123px",
    background: "#fffdf7",
    color: TEXT,
    padding: "42px 52px 34px",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "11px",
    fontFamily: bodyFamily,
    position: "relative",
    overflow: "hidden",
  });
  page.style.printColorAdjust = "exact";

  // 머리말
  const kicker = document.createElement("span");
  kicker.textContent = L(
    "브랜드 간판 연구소 · 브랜드 기획서 워크시트",
    "Tiny Brand Lab · Brand Planning Worksheet",
  );
  Object.assign(kicker.style, { fontFamily: bodyFamily, fontSize: "13px", fontWeight: "700", color: "#7a5310" });
  page.appendChild(kicker);

  const brandName = project.name.trim() || L("우리 브랜드", "Our Brand");
  const heading = fitTextBlock(L(`${brandName} 브랜드 기획서`, `${brandName} Brand Planning Worksheet`), {
    maxWidth: 690,
    maxLines: 1,
    baseSize: 36,
    minSize: 20,
    fontFamily: titleFamily,
    color: TEXT,
    lineHeight: 1.18,
  });
  page.appendChild(heading.el);
  const sloganLine = document.createElement("p");
  sloganLine.textContent = L(
    `슬로건: ${project.slogan.trim() || "아직 정하지 않았어요"}`,
    `Slogan: ${project.slogan.trim() || "Not decided yet"}`,
  );
  Object.assign(sloganLine.style, { margin: "0", fontFamily: bodyFamily, fontSize: "16px", lineHeight: "1.4", color: TEXT });
  page.appendChild(sloganLine);

  // 브랜드 요약 (왼쪽: 기본 정보 / 오른쪽: 팔레트)
  const summary = makeDiv("", {
    display: "grid",
    gridTemplateColumns: "1fr 1.05fr",
    gap: "16px",
    border: `2px solid ${LINE}`,
    borderRadius: "18px",
    padding: "14px 18px",
    background: "#ffffff",
    flex: "none",
  });
  const infoCol = makeDiv("", { display: "flex", flexDirection: "column", gap: "5px", minWidth: "0" });
  const symbolIcon = project.symbol.id === "none" ? null : getSymbolIcon(project.symbol.id);
  const symbolName = symbolIcon ? localizedIconName(symbolIcon) : L("없음", "None");
  const infoLines: Array<[string, string]> = [
    [
      L("업종·분위기", "Sector · Mood"),
      `${USE_CASE_LABELS[project.useCase]} · ${TONE_LABELS[project.tone]}`,
    ],
    [L("키워드", "Keywords"), `#${project.keywords[0] || "-"}  #${project.keywords[1] || "-"}`],
    [
      L("폰트", "Fonts"),
      L(
        `제목 ${pair.titleFamily} · 본문 ${pair.bodyFamily}`,
        `Title ${pair.titleFamily} · Body ${pair.bodyFamily}`,
      ),
    ],
    [L("심볼", "Symbol"), symbolName],
  ];
  for (const [label, value] of infoLines) {
    const line = makeDiv("", { display: "flex", gap: "8px", alignItems: "baseline" });
    const l = document.createElement("span");
    l.textContent = label;
    Object.assign(l.style, { fontFamily: bodyFamily, fontSize: "13px", color: SOFT, width: "74px", flex: "none" });
    const v = document.createElement("span");
    v.textContent = value;
    Object.assign(v.style, { fontFamily: bodyFamily, fontSize: "15px", lineHeight: "1.4", color: TEXT });
    line.append(l, v);
    infoCol.appendChild(line);
  }
  summary.appendChild(infoCol);

  const paletteCol = makeDiv("", { display: "flex", flexDirection: "column", gap: "6px", minWidth: "0" });
  const paletteTitle = document.createElement("span");
  paletteTitle.textContent = L("팔레트", "Palette");
  Object.assign(paletteTitle.style, { fontFamily: bodyFamily, fontSize: "13px", color: SOFT });
  paletteCol.appendChild(paletteTitle);
  const swatches = makeDiv("", { display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "6px" });
  for (const tokenName of PALETTE_TOKEN_ORDER) {
    const hex = tokens[tokenName];
    const cell = makeDiv("", { display: "flex", flexDirection: "column", gap: "2px", minWidth: "0" });
    const chip = makeDiv("", {
      height: "30px",
      borderRadius: "8px",
      background: hex,
      border: `1.5px solid ${hexToRgba(TEXT, 0.16)}`,
      boxSizing: "border-box",
    });
    const hexText = document.createElement("span");
    hexText.textContent = hex;
    Object.assign(hexText.style, { fontFamily: bodyFamily, fontSize: "10.5px", color: TEXT, lineHeight: "1.2" });
    const label = document.createElement("span");
    label.textContent = PALETTE_TOKEN_LABELS[tokenName];
    Object.assign(label.style, { fontFamily: bodyFamily, fontSize: "10.5px", color: SOFT, lineHeight: "1.2" });
    cell.append(chip, hexText, label);
    swatches.appendChild(cell);
  }
  paletteCol.appendChild(swatches);
  summary.appendChild(paletteCol);
  page.appendChild(summary);

  // 선택 이유 3칸
  const reasons: Array<[string, string]> = [
    [L("1. 이름을 고른 이유", "1. Why we chose this name"), project.story.nameReason],
    [
      L("2. 색·글자·심볼을 고른 이유", "2. Why we chose these colors, fonts, and symbol"),
      project.story.lookReason,
    ],
    [
      L("3. 손님이 기억했으면 하는 한 가지", "3. One thing we want customers to remember"),
      project.story.remember,
    ],
  ];
  for (const [label, answer] of reasons) {
    page.appendChild(sectionTitle(label, titleFamily));
    page.appendChild(answerBox(answer, bodyFamily, titleFamily));
  }

  // 자기평가 체크리스트
  page.appendChild(sectionTitle(L("4. 스스로 점검해요", "4. Self-check"), titleFamily));
  const checklist = [
    L("이름이 키워드와 분위기에 어울리나요?", "Does the name fit the keywords and mood?"),
    L("색·글자·심볼이 같은 느낌으로 모였나요?", "Do the colors, fonts, and symbol share one feel?"),
    L("글자와 배경의 대비가 읽기 좋나요?", "Is the text easy to read against the background?"),
    L("상표 검색으로 이름 중복을 확인했나요?", "Did you check for name conflicts with a trademark search?"),
  ];
  const list = makeDiv("", { display: "flex", flexDirection: "column", gap: "6px" });
  for (const item of checklist) {
    const row = makeDiv("", { display: "flex", alignItems: "center", gap: "10px" });
    const box = makeDiv("", {
      width: "20px",
      height: "20px",
      border: `2.5px solid ${TEXT}`,
      borderRadius: "6px",
      boxSizing: "border-box",
      flex: "none",
    });
    const text = document.createElement("span");
    text.textContent = item;
    Object.assign(text.style, { fontFamily: bodyFamily, fontSize: "16px", lineHeight: "1.4", color: TEXT });
    row.append(box, text);
    list.appendChild(row);
  }
  page.appendChild(list);

  const note = document.createElement("p");
  note.textContent = L(
    "※ 이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요. · 브랜드 간판 연구소",
    "※ Name candidates are just ideas. Before using one, always check for conflicts with an official trademark search and verify the business name and domain. · Tiny Brand Lab",
  );
  Object.assign(note.style, {
    margin: "auto 0 0",
    fontFamily: bodyFamily,
    fontSize: "12px",
    lineHeight: "1.45",
    color: SOFT,
  });
  page.appendChild(note);
  return page;
}

export async function printBrandWorksheet(project: BrandProject): Promise<void> {
  await loadFontPair(project.fontPair);
  await waitForFontsReady();
  printSheet(renderWorksheetSheet(project), "worksheet");
}

