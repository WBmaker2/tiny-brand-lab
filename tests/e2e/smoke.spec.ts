import { expect, test, type Page } from "@playwright/test";
import {
  installPrintStub,
  openTemplate,
  readPng,
  saveDownload,
  startBrand,
  waitSaved,
} from "./helpers";

async function downloadPng(page: Page, trigger: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), trigger()]);
  return saveDownload(download);
}

/**
 * Firefox·WebKit 스모크 테스트: 홈 → 브랜드 만들기 → 이름 바꾸기·되돌리기 → 템플릿 전환 →
 * PNG 저장(명함 1800×1080) → A4 인쇄(메뉴판)까지 핵심 흐름이 동작하는지 확인한다.
 * (실제 iOS·Android 기기 대신 WebKit(사파리 엔진)과 Firefox에서 핵심 흐름을 점검한다)
 */
test.describe("크로스 브라우저 스모크", () => {
  test("브랜드 만들기 → 되돌리기 → 명함 PNG → 메뉴판 A4 인쇄", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await installPrintStub(page);
    const firstName = await startBrand(page);
    await waitSaved(page);

    // 이름 변경 → 되돌리기
    await page.locator("#kit-name").fill("구름팝");
    await expect(page.locator(".preview-stage .tbl-mark__name")).toContainText("구름팝");
    await page.getByTestId("undo-button").click();
    await expect(page.locator("#kit-name")).toHaveValue(firstName);
    await page.locator("#kit-name").fill("구름팝");
    await waitSaved(page);

    // 새 템플릿(명함) 미리보기와 PNG 저장
    await openTemplate(page, "card");
    await expect(page.locator(".preview-stage .tbl-template--card")).toBeVisible();
    const card = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(card.filename).toMatch(/^tiny-brand_card_\d{8}\.png$/);
    expect(readPng(card.buffer)).toMatchObject({ width: 1800, height: 1080 });

    // 메뉴판 A4 인쇄 시트
    await openTemplate(page, "menu");
    await expect(page.locator(".preview-stage .tbl-template--menu")).toBeVisible();
    await page.locator('[data-testid="export-print"]').click();
    await expect
      .poll(async () => page.evaluate(() => document.querySelectorAll("#print-root .print-sheet").length))
      .toBe(1);
    await expect(page.locator('#print-root .print-sheet[data-template="menu"]')).toContainText("구름팝");

    expect(errors).toEqual([]);
  });
});
