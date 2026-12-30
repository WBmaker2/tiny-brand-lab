import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

export type StartOptions = {
  k1?: string;
  k2?: string;
  tone?: "귀여움" | "단정" | "유쾌" | "전통";
  useCase?: string;
  /** 태그 클릭 대신 직접 입력 */
  direct?: boolean;
};

/** 홈 → 설정 → 이름 후보까지 진행한다 (이름을 아직 고르지 않은 상태) */
export async function reachCandidates(page: Page, options: StartOptions = {}): Promise<void> {
  const { k1 = "팝콘", k2 = "구름", tone = "귀여움", useCase, direct = false } = options;
  await page.goto("/");
  await page.getByTestId("new-brand").click();
  await expect(page.getByTestId("make-names")).toBeVisible();
  if (useCase) {
    await page.locator(".radio-card", { hasText: useCase }).click();
  }
  if (direct) {
    await page.locator("#keyword-1").fill(k1);
    await page.locator("#keyword-2").fill(k2);
  } else {
    await page.locator(`.tag-chip[data-tag="${k1}"]`).click();
    await page.locator(`.tag-chip[data-tag="${k2}"]`).click();
  }
  if (tone !== "귀여움") {
    await page.locator(".radio-card", { hasText: tone }).click();
  }
  await page.getByTestId("make-names").click();
  await expect(page.locator("#candidate-list .candidate-card")).toHaveCount(5);
}

/** 홈 → 설정 → 후보 → 첫 후보 선택 → 브랜드 키트 편집 화면 */
export async function startBrand(page: Page, options: StartOptions = {}): Promise<string> {
  await reachCandidates(page, options);
  const firstName = (await page.locator(".candidate-card__name").first().textContent()) ?? "";
  await page.locator(".candidate-card__select").first().click();
  await expect(page.locator(".kit")).toBeVisible();
  await expect(page.locator(".preview-stage .tbl-template")).toBeVisible();
  return firstName;
}

export async function waitSaved(page: Page): Promise<void> {
  await expect(page.getByTestId("save-status")).toHaveText("저장됨 ✓", { timeout: 5000 });
}

/** 템플릿 탭을 누르고 해당 템플릿 미리보기가 그려질 때까지 기다린다 */
export async function openTemplate(page: Page, template: string): Promise<void> {
  await page.locator(`#tab-${template}`).click();
  await expect(page.locator(`.preview-stage .tbl-template--${template}`)).toBeVisible();
  await expect(page.locator(`#tab-${template}`)).toHaveAttribute("aria-selected", "true");
}

/** 팔레트 이름으로 선택 (추천/전체 중 첫 번째 것) */
export async function choosePalette(page: Page, name: string): Promise<void> {
  await page.locator(".palette-option", { hasText: name }).first().click();
}

export function readPng(buffer: Buffer): { width: number; height: number; bitDepth: number; colorType: number } {
  const signature = buffer.subarray(0, 8).toString("hex");
  if (signature !== "89504e470d0a1a0a") throw new Error("PNG 파일이 아니에요.");
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bitDepth: buffer.readUInt8(24),
    colorType: buffer.readUInt8(25),
  };
}

export type Downloaded = { filename: string; buffer: Buffer };

export async function saveDownload(download: import("@playwright/test").Download): Promise<Downloaded> {
  const filename = download.suggestedFilename();
  const path = await download.path();
  if (!path) throw new Error("다운로드 파일 경로를 찾지 못했어요.");
  return { filename, buffer: readFileSync(path) };
}

/** 인쇄 대화상자를 가로채서 print 시점의 #print-root 상태를 기록한다 (afterprint는 일부러 보내지 않음) */
export async function installPrintStub(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __prints: Array<Record<string, unknown>> };
    w.__prints = [];
    window.print = () => {
      const root = document.getElementById("print-root");
      const tpl = root?.querySelector(".tbl-template, .tbl-sheet-print") as HTMLElement | null;
      w.__prints.push({
        printing: document.body.dataset.printing ?? null,
        sheets: root?.querySelectorAll(".print-sheet").length ?? 0,
        template: tpl?.dataset.template ?? null,
        className: tpl?.className ?? null,
        text: tpl?.textContent ?? "",
        rect: tpl
          ? { width: tpl.getBoundingClientRect().width, height: tpl.getBoundingClientRect().height }
          : null,
      });
    };
  });
}

export async function getPrintLog(page: Page): Promise<Array<Record<string, unknown>>> {
  return page.evaluate(
    () => (window as unknown as { __prints: Array<Record<string, unknown>> }).__prints,
  );
}

/** 텍스트가 템플릿(안전 영역) 밖으로 넘치지 않았는지 검사한다 */
export async function measureTemplateOverflow(page: Page, rootSelector: string): Promise<{
  scrollOverflow: boolean;
  outside: string[];
  truncated: boolean;
  sizes: { width: number; height: number };
}> {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector) as HTMLElement | null;
    if (!root) return { scrollOverflow: true, outside: ["root 없음"], truncated: false, sizes: { width: 0, height: 0 } };
    const rootRect = root.getBoundingClientRect();
    const tolerance = 1.5;
    const outside: string[] = [];
    const textEls = Array.from(
      root.querySelectorAll<HTMLElement>(
        ".tbl-fit__line, .tbl-mark__name-line, .tbl-mark__slogan-line, .tbl-menu__price, .tbl-menu__card > div, .tbl-badge-pill",
      ),
    );
    for (const el of textEls) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (
        rect.left < rootRect.left - tolerance ||
        rect.right > rootRect.right + tolerance ||
        rect.top < rootRect.top - tolerance ||
        rect.bottom > rootRect.bottom + tolerance
      ) {
        outside.push(`${el.className || el.tagName}: "${(el.textContent ?? "").slice(0, 24)}"`);
      }
    }
    return {
      scrollOverflow: root.scrollWidth > root.clientWidth + 1 || root.scrollHeight > root.clientHeight + 1,
      outside,
      truncated: root.textContent?.includes("…") ?? false,
      sizes: { width: rootRect.width, height: rootRect.height },
    };
  }, rootSelector);
}

/** localStorage에 프로젝트를 직접 심고 키트 화면을 연다 */
export async function seedProject(page: Page, project: Record<string, unknown>): Promise<void> {
  await page.addInitScript((data) => {
    if (!localStorage.getItem("tiny-brand-lab:v1:projects")) {
      localStorage.setItem("tiny-brand-lab:v1:projects", JSON.stringify([data]));
      localStorage.setItem("tiny-brand-lab:v1:currentId", String(data.id));
    }
  }, project);
  await page.goto(`/#/kit/${encodeURIComponent(String(project.id))}`);
  await expect(page.locator(".kit")).toBeVisible();
  await expect(page.locator(".preview-stage .tbl-template")).toBeVisible();
}
