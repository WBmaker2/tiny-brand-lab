import { expect, test, type Page } from "@playwright/test";
import {
  getPrintLog,
  installPrintStub,
  openTemplate,
  reachCandidates,
  readPng,
  saveDownload,
  startBrand,
  waitSaved,
} from "./helpers";

// 내보내기·인쇄·JSON 테스트는 서비스 워커 없이 페이지 요청을 그대로 관찰한다
test.use({ serviceWorkers: "block" });

async function downloadPng(page: Page, trigger: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 45_000 }), trigger()]);
  return saveDownload(download);
}

async function alphaStats(page: Page, buffer: Buffer): Promise<{ corner: number; opaqueSamples: number; width: number; height: number }> {
  return page.evaluate(async (base64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${base64}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    ctx.drawImage(img, 0, 0);
    const corner = ctx.getImageData(3, 3, 1, 1).data[3];
    // 카드 전체를 격자로 훑어 불투명한 픽셀(로고 내용)이 있는지 확인한다
    let opaqueSamples = 0;
    const step = Math.max(8, Math.floor(img.width / 48));
    for (let y = 0; y < img.height; y += step) {
      for (let x = 0; x < img.width; x += step) {
        if (ctx.getImageData(x, y, 1, 1).data[3] > 200) opaqueSamples += 1;
      }
    }
    return { corner, opaqueSamples, width: img.width, height: img.height };
  }, buffer.toString("base64"));
}

function pdfPageCount(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const pageObjects = text.match(/\/Type\s*\/Page\b(?!s)/g);
  if (pageObjects && pageObjects.length > 0) return pageObjects.length;
  const counts = [...text.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  return counts.length > 0 ? Math.max(...counts) : 0;
}

test.describe("PNG 저장", () => {
  test("간판 PNG 2400×800, 로고 카드 PNG 1080/2048·투명 알파", async ({ page }) => {
    await startBrand(page);
    await waitSaved(page);

    // 간판: 1200×400 노드 × 2 = 2400×800
    const sign = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(sign.filename).toMatch(/^tiny-brand_sign_\d{8}\.png$/);
    const signPng = readPng(sign.buffer);
    expect(signPng).toMatchObject({ width: 2400, height: 800 });
    expect(sign.buffer.length).toBeGreaterThan(10_000);
    await expect(page.locator(".toast")).toContainText("PNG를 저장했어요");

    // 로고 카드: 1080×1080 (RGB/불투명)
    await openTemplate(page, "logo");
    const logo1080 = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(logo1080.filename).toMatch(/^tiny-brand_logo_\d{8}\.png$/);
    expect(readPng(logo1080.buffer)).toMatchObject({ width: 1080, height: 1080 });

    // 로고 카드: 투명 배경 + 2048×2048 → 모서리는 투명, 가운데는 불투명
    await page.locator(".segmented__item", { hasText: "투명 (PNG)" }).click();
    await page.locator(".segmented__item", { hasText: "2048×2048" }).click();
    await expect(page.locator(".preview-notes")).toContainText("PNG 2048×2048px");
    const logoHd = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(logoHd.filename).toMatch(/^tiny-brand_logo_\d{8}\.png$/);
    const hdPng = readPng(logoHd.buffer);
    expect(hdPng).toMatchObject({ width: 2048, height: 2048, colorType: 6 });
    const pixels = await alphaStats(page, logoHd.buffer);
    expect(pixels).toMatchObject({ width: 2048, height: 2048 });
    expect(pixels.corner).toBe(0);
    expect(pixels.opaqueSamples).toBeGreaterThan(20);

    // 메뉴판 PNG 1240×1754
    await openTemplate(page, "menu");
    await expect(page.locator(".preview-notes")).toContainText("PNG 1240×1754px");
    const menu = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(menu.filename).toMatch(/^tiny-brand_menu_\d{8}\.png$/);
    expect(readPng(menu.buffer)).toMatchObject({ width: 1240, height: 1754 });

    // 가이드 카드는 PNG 버튼이 없다
    await openTemplate(page, "guide");
    await expect(page.locator('[data-testid="export-png"]')).toBeHidden();
  });

  test("PNG를 만들지 못하면 안내하고 인쇄로 저장하거나 다시 시도할 수 있다", async ({ page }) => {
    await installPrintStub(page);
    await startBrand(page);
    await waitSaved(page);
    await openTemplate(page, "menu");
    // html-to-image 청크 요청을 막아 실패 상황을 만든다
    await page.route(/html-to-image|assets\/es-.*\.js$/, (route) => route.abort());
    await page.locator('[data-testid="export-png"]').click();
    const dialog = page.getByRole("dialog", { name: "PNG를 만들지 못했어요" });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog).toContainText("다시 시도하거나 인쇄로 저장해 주세요");
    // 인쇄할 수 있는 템플릿이면 ‘인쇄로 저장’으로 바로 인쇄 흐름을 연다
    await dialog.getByRole("button", { name: "인쇄로 저장" }).click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    expect((await getPrintLog(page))[0]).toMatchObject({ template: "menu", sheets: 1 });

    // 다시 시도하면 성공한다
    await page.unroute(/html-to-image|assets\/es-.*\.js$/);
    const menu = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(menu.filename).toMatch(/^tiny-brand_menu_\d{8}\.png$/);
    expect(readPng(menu.buffer)).toMatchObject({ width: 1240, height: 1754 });

  });

  test("인쇄가 없는 템플릿(간판)은 PNG 실패 시 다시 시도 안내만 한다", async ({ page }) => {
    await startBrand(page);
    await waitSaved(page);
    await page.route(/html-to-image|assets\/es-.*\.js$/, (route) => route.abort());
    await page.locator('[data-testid="export-png"]').click();
    const signDialog = page.getByRole("dialog", { name: "PNG를 만들지 못했어요" });
    await expect(signDialog).toBeVisible({ timeout: 15_000 });
    await expect(signDialog).toContainText("잠시 뒤 다시 시도해 주세요");
    await expect(signDialog.getByRole("button", { name: "인쇄로 저장" })).toHaveCount(0);
    await signDialog.locator(".modal__footer").getByRole("button", { name: "닫기" }).click();
    await page.unroute(/html-to-image|assets\/es-.*\.js$/);
  });
});

test.describe("A4 인쇄", () => {
  test("메뉴판·포스터·가이드 카드 인쇄: UI 숨김, A4 1장, 내용·규격 확인", async ({ page }) => {
    await installPrintStub(page);
    await startBrand(page);
    await page.locator(".chip-suggestion").first().click();
    await waitSaved(page);

    // ── 메뉴판 ──────────────────────────────────────────
    await openTemplate(page, "menu");
    await page.locator('[data-testid="export-print"]').click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    let logs = await getPrintLog(page);
    expect(logs[0]).toMatchObject({ template: "menu", sheets: 1, printing: "menu" });
    expect(String(logs[0].text)).toContain("대표 메뉴");

    // 인쇄 미디어: UI 숨김, 템플릿만 A4 크기로 보인다
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#app")).toBeHidden();
    await expect(page.locator("#overlay-root")).toBeHidden();
    await expect(page.locator("#toast-root")).toBeHidden();
    await expect(page.locator("#print-root")).toBeVisible();
    const sheetBox = await page.locator("#print-root .print-sheet").boundingBox();
    expect(sheetBox?.width).toBeCloseTo(793.7, 0);
    expect(sheetBox?.height).toBeCloseTo(1122.5, 0);
    // 템플릿이 인쇄 페이지 밖으로 넘치지 않는다
    const fit = await page.evaluate(() => {
      const root = document.querySelector("#print-root .tbl-template--menu") as HTMLElement;
      const sheet = document.querySelector("#print-root .print-sheet") as HTMLElement;
      const r = root.getBoundingClientRect();
      const s = sheet.getBoundingClientRect();
      return {
        fits: r.left >= s.left - 0.5 && r.right <= s.right + 0.5 && r.top >= s.top - 0.5 && r.bottom <= s.bottom + 0.5,
        scrollW: root.scrollWidth,
        clientW: root.clientWidth,
        scrollH: root.scrollHeight,
        clientH: root.clientHeight,
      };
    });
    expect(fit.fits).toBe(true);
    expect(fit.scrollW).toBeLessThanOrEqual(fit.clientW + 1);
    expect(fit.scrollH).toBeLessThanOrEqual(fit.clientH + 1);
    let pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdf.byteLength).toBeGreaterThan(20_000);
    expect(pdfPageCount(pdf)).toBe(1);
    await page.emulateMedia({ media: "screen" });

    // ── 포스터 ──────────────────────────────────────────
    await openTemplate(page, "poster");
    await page.locator("#poster-title").fill("겨울 별빛 전시회");
    await page.locator("#poster-date").fill("12월 30일~1월 5일");
    await page.locator(".segmented__item", { hasText: "위쪽 띠" }).click();
    await page.locator('[data-testid="export-print"]').click();
    const emptyDialog = page.getByRole("dialog", { name: "비어 있는 항목이 있어요" });
    await expect(emptyDialog).toBeVisible();
    await emptyDialog.getByRole("button", { name: "이대로 계속" }).click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(2);
    logs = await getPrintLog(page);
    expect(logs[1]).toMatchObject({ template: "poster", sheets: 1, printing: "poster" });
    expect(String(logs[1].text)).toContain("겨울 별빛 전시회");
    expect(String(logs[1].text)).toContain("12월 30일~1월 5일");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#app")).toBeHidden();
    pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
    await page.emulateMedia({ media: "screen" });

    // ── 브랜드 가이드 카드 ───────────────────────────────
    await openTemplate(page, "guide");
    await page.locator('[data-testid="export-print"]').click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(3);
    logs = await getPrintLog(page);
    expect(logs[2]).toMatchObject({ template: "guide", sheets: 1, printing: "guide" });
    const guideText = String(logs[2].text);
    for (const piece of ["브랜드 가이드", "가로형 로고", "세로형 로고", "팔레트", "폰트", "사용 팁", "OFL", "상표 검색"]) {
      expect(guideText).toContain(piece);
    }
    for (const hex of ["#f4a261", "#e76f51", "#2a7f74", "#fff6e0", "#3a2a1a"]) {
      expect(guideText).toContain(hex);
    }
    await page.emulateMedia({ media: "print" });
    pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
    await page.emulateMedia({ media: "screen" });

    // 패널의 [브랜드 가이드 인쇄] 버튼으로도 인쇄할 수 있다 (가이드 탭에서 보이는 버튼)
    await page.getByTestId("print-guide-panel").click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(4);
    logs = await getPrintLog(page);
    expect(logs[3]).toMatchObject({ template: "guide" });
    await expect(page.locator("#tab-guide")).toHaveAttribute("aria-selected", "true");
  });
});

test.describe("후보 비교 카드·교사 가이드·JSON", () => {
  test("이름 후보 비교 카드 인쇄 (A4 1장, 후보 5개)", async ({ page }) => {
    await installPrintStub(page);
    await reachCandidates(page);
    const names = await page.locator(".candidate-card__name").allTextContents();
    await page.getByTestId("print-candidates").click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    const logs = await getPrintLog(page);
    expect(logs[0]).toMatchObject({ template: "candidates", sheets: 1 });
    const text = String(logs[0].text);
    expect(text).toContain("이름 후보 비교");
    expect(text).toContain("분위기 귀여움");
    for (const name of names) expect(text).toContain(name);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#app")).toBeHidden();
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
  });

  test("교사 수업 가이드와 상표 검색 체크리스트 인쇄", async ({ page }) => {
    await installPrintStub(page);
    await page.goto("/");
    await page.getByTestId("teacher-guide").click();
    const dialog = page.getByRole("dialog", { name: "교사 수업 가이드" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("40분 수업 흐름");
    await expect(dialog).toContainText("발표 질문");
    await expect(dialog).toContainText("평가 관찰 포인트 (점수 없음)");
    await expect(dialog).toContainText("상표 검색 체크리스트");
    await expect(dialog).toContainText("법률 자문이 아니에요");
    await expect(dialog).toContainText("4~6차시 프로젝트 흐름");
    await expect(dialog).toContainText("1차시 · 브랜드 이해와 조사");
    await expect(dialog).toContainText("6차시 · 발표와 상표 확인");

    await page.getByTestId("print-checklist").click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    const logs = await getPrintLog(page);
    expect(logs[0]).toMatchObject({ template: "checklist", sheets: 1 });
    const text = String(logs[0].text);
    expect(text).toContain("상표 검색 체크리스트");
    expect(text).toContain("키프리스");
    expect(text).toContain("도메인");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#overlay-root")).toBeHidden();
    let pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);

    // 차시별 수업 계획 인쇄 (인쇄 미리보기에서 화면으로 돌아온 뒤 버튼을 누른다)
    await page.emulateMedia({ media: "screen" });
    await expect(dialog).toBeVisible();
    await page.getByTestId("print-lesson-plan").click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(2);
    const planLogs = await getPrintLog(page);
    expect(planLogs[1]).toMatchObject({ template: "lesson-plan", sheets: 1 });
    const planText = String(planLogs[1].text);
    for (const piece of ["4~6차시", "1차시", "2차시", "이름 정하기", "6차시", "발표와 상표 확인", "상표 검색", "법률 자문이 아니에요"]) {
      expect(planText).toContain(piece);
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#overlay-root")).toBeHidden();
    pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
  });

  test("업데이트 내역·라이선스·도움말 대화상자", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "업데이트 내역" }).click();
    const history = page.getByRole("dialog", { name: "업데이트 내역" });
    await expect(history).toBeVisible();
    await expect(history).toContainText("구현 계획");
    await page.keyboard.press("Escape");
    await expect(history).toHaveCount(0);

    await page.getByRole("button", { name: "라이선스", exact: true }).click();
    const licenses = page.getByRole("dialog", { name: "라이선스" });
    await expect(licenses).toBeVisible();
    await expect(licenses).toContainText("SIL OPEN FONT LICENSE", { timeout: 5000 });
    await expect(licenses).toContainText("Gowun Dodum");
    await expect(licenses).toContainText("html-to-image");
    await page.keyboard.press("Escape");
    await expect(licenses).toHaveCount(0);

    await page.locator(".app-header__actions").getByRole("button", { name: "도움말 열기" }).click();
    const help = page.getByRole("dialog", { name: "도움말" });
    await expect(help).toBeVisible();
    await expect(help).toContainText("상표 검색");
    await expect(help).toContainText("개인정보");
    await page.keyboard.press("Escape");
    await expect(help).toHaveCount(0);
  });

  test("JSON 내보내기 → 전체 삭제 → 가져오기 왕복, 잘못된 파일은 이유 안내", async ({ page }) => {
    await startBrand(page, { k1: "커피", k2: "빵", useCase: "음식점·카페" });
    await page.locator("#kit-name").fill("커피빵");
    await page.locator("#kit-slogan").fill("매일 갓 구운 빵");
    await page.locator(".icon-option[data-symbol='bread']").click();
    await waitSaved(page);

    // 내보내기
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("export-json").click(),
    ]);
    const json = await saveDownload(download);
    expect(json.filename).toMatch(/^tiny-brand_project_\d{8}\.json$/);
    const parsed = JSON.parse(json.buffer.toString("utf8"));
    expect(parsed.format).toBe("tiny-brand-lab");
    expect(parsed.version).toBe(1);
    expect(parsed.project.name).toBe("커피빵");
    expect(parsed.project.slogan).toBe("매일 갓 구운 빵");
    expect(parsed.project.symbol.id).toBe("bread");
    const originalId = parsed.project.id;

    // 홈에서 전체 삭제 (2차 확인)
    await page.locator(".app-header__back").click();
    await page.getByTestId("clear-all").click();
    const clearDialog = page.getByRole("dialog", { name: "전체 삭제할까요?" });
    await expect(clearDialog).toBeVisible();
    await clearDialog.getByRole("button", { name: "전체 삭제" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(0);
    await expect(page.locator(".section-count")).toHaveText("(0 / 10)");

    // 잘못된 JSON은 이유를 알려 준다
    await page.setInputFiles("#import-json-input", {
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{not json"),
    });
    const errorDialog = page.getByRole("dialog", { name: "가져오지 못했어요" });
    await expect(errorDialog).toBeVisible();
    await expect(errorDialog).toContainText("JSON 파일을 읽지 못했어요");
    await errorDialog.getByRole("button", { name: "확인" }).click();

    // 형식이 다른 JSON
    await page.setInputFiles("#import-json-input", {
      name: "other.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ format: "other", version: 1, project: {} })),
    });
    await expect(errorDialog).toBeVisible();
    await expect(errorDialog).toContainText("format");
    await errorDialog.getByRole("button", { name: "확인" }).click();

    // 올바른 JSON 가져오기
    await page.setInputFiles("#import-json-input", {
      name: json.filename,
      mimeType: "application/json",
      buffer: json.buffer,
    });
    const importDialog = page.getByRole("dialog", { name: "브랜드를 가져올까요?" });
    await expect(importDialog).toBeVisible();
    await expect(importDialog).toContainText("커피빵");
    await importDialog.getByRole("button", { name: "가져오기" }).click();
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.locator("#kit-name")).toHaveValue("커피빵");
    await expect(page.locator("#kit-slogan")).toHaveValue("매일 갓 구운 빵");
    await expect(page.locator(".icon-option[data-symbol='bread']")).toHaveClass(/icon-option--active/);
    await expect(page.locator(".app-header__title")).toHaveText("커피빵");
    await waitSaved(page);
    // 새 ID가 발급된다
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("tiny-brand-lab:v1:projects") ?? "[]"));
    expect(stored).toHaveLength(1);
    expect(stored[0].id).not.toBe(originalId);
  });
});
