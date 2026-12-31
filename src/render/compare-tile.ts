import { getFontPair } from "../data/fonts";
import { getSymbolIcon } from "../data/icons";
import { TONE_LABELS } from "../data/naming";
import { PALETTE_TOKEN_ORDER } from "../data/palettes";
import { USE_CASE_LABELS } from "../domain/brand";
import { effectiveTokens } from "../domain/palette";
import type { BrandProject } from "../domain/types";
import { localizedFontPairName, localizedIconName } from "../i18n/content";
import { L } from "../i18n/lang";
import { fitTextBlock } from "./base";
import { bodyFontStack, makeDiv, titleFontStack } from "./brand-mark";
import { createScaledPreview } from "./index";
import { hexToRgba } from "./patterns";

const INK = "#2b2d42";
const SOFT = "#55586c";

/** 모둠 비교 보드 타일: 축소 간판 + 이름 + 팔레트 + 폰트·심볼·슬로건·기억할 한 가지 */
export function renderCompareTile(project: BrandProject, widthPx: number): HTMLElement {
  const tokens = effectiveTokens(project);
  const pair = getFontPair(project.fontPair);
  const innerWidth = widthPx - 24;
  const tile = makeDiv("tbl-compare-tile", {
    width: `${widthPx}px`,
    boxSizing: "border-box",
    background: "#ffffff",
    border: `2px solid ${hexToRgba(INK, 0.16)}`,
    borderRadius: "16px",
    padding: "10px 10px 12px",
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    overflow: "hidden",
    flex: "none",
    color: INK,
  });
  tile.style.printColorAdjust = "exact";

  const preview = createScaledPreview(project, "sign");
  preview.stage.style.width = `${innerWidth}px`;
  preview.stage.style.height = `${Math.round(innerWidth / 3)}px`;
  preview.stage.style.aspectRatio = "auto";
  preview.stage.style.boxShadow = "none";
  preview.stage.style.borderRadius = "6px";
  preview.scaler.style.transform = `scale(${innerWidth / 1200})`;
  tile.appendChild(preview.stage);

  const name = fitTextBlock(project.name.trim() || L("이름 없음", "Untitled"), {
    maxWidth: innerWidth,
    maxLines: 1,
    baseSize: 25,
    minSize: 14,
    fontFamily: titleFontStack(project.fontPair),
    color: INK,
    lineHeight: 1.2,
  });
  tile.appendChild(name.el);

  const sub = document.createElement("span");
  sub.textContent = `${TONE_LABELS[project.tone]} · ${USE_CASE_LABELS[project.useCase]}`;
  Object.assign(sub.style, {
    fontFamily: bodyFontStack(project.fontPair),
    fontSize: "12px",
    lineHeight: "1.3",
    color: SOFT,
  });
  tile.appendChild(sub);

  const swatches = makeDiv("tbl-compare-tile__palette", {
    display: "flex",
    height: "14px",
    borderRadius: "6px",
    overflow: "hidden",
    border: "1px solid rgba(0, 0, 0, 0.08)",
    margin: "1px 0",
  });
  for (const tokenName of PALETTE_TOKEN_ORDER) {
    swatches.appendChild(makeDiv("", { flex: "1 1 0", background: tokens[tokenName] }));
  }
  tile.appendChild(swatches);

  const icon = project.symbol.id === "none" ? null : getSymbolIcon(project.symbol.id);
  const symbolName = icon ? localizedIconName(icon) : "";
  const pairName = localizedFontPairName(project.fontPair, pair.name);
  const sloganValue = project.slogan.trim();
  const metaLines = [
    L(`폰트 ${pairName}`, `Font ${pairName}`),
    icon ? L(`심볼 ${symbolName}`, `Symbol ${symbolName}`) : L("심볼 없음", "No symbol"),
    sloganValue ? L(`슬로건 ${sloganValue}`, `Slogan ${sloganValue}`) : L("슬로건 없음", "No slogan"),
  ];
  if (project.story.remember.trim()) {
    metaLines.push(
      L(`기억할 한 가지 ${project.story.remember.trim()}`, `Remember ${project.story.remember.trim()}`),
    );
  }
  for (const line of metaLines) {
    const block = fitTextBlock(line, {
      maxWidth: innerWidth,
      maxLines: 1,
      baseSize: 13.5,
      minSize: 10,
      fontFamily: bodyFontStack(project.fontPair),
      color: INK,
      lineHeight: 1.4,
    });
    tile.appendChild(block.el);
  }
  return tile;
}
