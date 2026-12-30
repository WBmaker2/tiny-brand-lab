import { loadFontPair, waitForFontsReady } from "../app/fonts";
import { TEMPLATES } from "../domain/templates";
import type { BrandProject, TemplateId } from "../domain/types";
import { renderTemplate } from "../render";

let activeCleanup: (() => void) | null = null;

/**
 * 준비된 DOM 노드를 #print-root에 넣고 인쇄 대화상자를 연다.
 * afterprint에서 인쇄 영역을 정리한다.
 */
export function printSheet(node: HTMLElement, templateName?: string): void {
  const printRoot = document.getElementById("print-root");
  if (!printRoot) throw new Error("인쇄 영역을 찾지 못했어요.");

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

/** 인쇄용 템플릿을 #print-root에 준비하고 인쇄 대화상자를 연다 */
export async function printTemplate(project: BrandProject, template: TemplateId): Promise<void> {
  const meta = TEMPLATES[template];
  if (!meta.printable) {
    throw new Error(`${meta.label}은(는) 인쇄할 수 없어요. PNG로 저장해 주세요.`);
  }
  if (!document.getElementById("print-root")) throw new Error("인쇄 영역을 찾지 못했어요.");

  await loadFontPair(project.fontPair);
  await waitForFontsReady();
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
