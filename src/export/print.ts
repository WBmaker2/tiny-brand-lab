import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { TEMPLATES } from "../domain/templates";
import type { BrandProject, TemplateId } from "../domain/types";
import { L } from "../i18n/lang";
import { renderTemplate } from "../render";

let activeCleanup: (() => void) | null = null;

/**
 * 준비된 DOM 노드를 #print-root에 넣고 인쇄 대화상자를 연다.
 * afterprint에서 인쇄 영역을 정리한다.
 */
export function printSheet(node: HTMLElement, templateName?: string): void {
  const printRoot = document.getElementById("print-root");
  if (!printRoot) throw new Error(L("인쇄 영역을 찾지 못했어요.", "Could not find the print area."));

  if (activeCleanup) activeCleanup();

  const sheet = document.createElement("div");
  sheet.className = "print-sheet";
  if (templateName) {
    sheet.dataset.template = templateName;
    node.dataset.template = templateName;
  }
  sheet.appendChild(node);
  printRoot.replaceChildren(sheet);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    printRoot.replaceChildren();
    delete document.body.dataset.printing;
    window.removeEventListener("afterprint", cleanup);
    if (activeCleanup === cleanup) activeCleanup = null;
  };
  activeCleanup = cleanup;
  window.addEventListener("afterprint", cleanup);

  document.body.dataset.printing = templateName ?? "custom";
  window.print();
}

/**
 * 명함 A4 8장 배열 시트 (2열 × 4행, 90×54mm).
 * 명함 노드(900×540px)를 90mm(=340.16px)에 맞춰 0.37795배로 줄여 넣는다.
 */
export const CARD_PRINT_SCALE = 340.157 / 900;

export function buildCardPrintSheet(project: BrandProject): HTMLElement {
  const sheet = document.createElement("div");
  sheet.className = "tbl-sheet-print card-print-sheet";
  Object.assign(sheet.style, {
    width: "794px",
    height: "1123px",
    background: "#ffffff",
    padding: "22mm 15mm 20mm",
    boxSizing: "border-box",
    display: "grid",
    gridTemplateColumns: "repeat(2, 90mm)",
    gridTemplateRows: "repeat(4, 54mm)",
    justifyContent: "space-between",
    alignContent: "space-between",
  });
  for (let i = 0; i < 8; i += 1) {
    const item = document.createElement("div");
    item.className = "card-print-item";
    Object.assign(item.style, {
      width: "90mm",
      height: "54mm",
      overflow: "hidden",
      position: "relative",
      boxSizing: "border-box",
    });
    const rendered = renderTemplate(project, "card");
    rendered.el.style.transform = `scale(${CARD_PRINT_SCALE})`;
    rendered.el.style.transformOrigin = "left top";
    item.appendChild(rendered.el);
    sheet.appendChild(item);
  }
  return sheet;
}

/** 인쇄용 템플릿을 #print-root에 준비하고 인쇄 대화상자를 연다 */
export async function printTemplate(project: BrandProject, template: TemplateId): Promise<void> {
  const meta = TEMPLATES[template];
  if (!meta.printable) {
    throw new Error(
      L(
        `${meta.label}은(는) 인쇄할 수 없어요. PNG로 저장해 주세요.`,
        `${meta.label} can't be printed. Please save it as PNG instead.`,
      ),
    );
  }
  if (!document.getElementById("print-root")) {
    throw new Error(L("인쇄 영역을 찾지 못했어요.", "Could not find the print area."));
  }

  await loadFontPair(project.fontPair);
  await waitForFontsReady();
  if (template === "card") {
    printSheet(buildCardPrintSheet(project), "card");
    return;
  }
  const rendered = renderTemplate(project, template);
  printSheet(rendered.el, template);
}

/** 화면 전환·테스트 정리용 */
export function resetPrintArea(): void {
  if (activeCleanup) activeCleanup();
  const printRoot = document.getElementById("print-root");
  printRoot?.replaceChildren();
  delete document.body.dataset.printing;
}
