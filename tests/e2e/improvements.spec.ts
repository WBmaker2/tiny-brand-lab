import { expect, test, type Page } from "@playwright/test";
import {
  getPrintLog,
  installPrintStub,
  openTemplate,
  readPng,
  saveDownload,
  seedProject,
  startBrand,
  waitSaved,
} from "./helpers";

function pdfPageCount(buffer: Buffer): number {
  const text = buffer.toString("latin1");
  const pageObjects = text.match(/\/Type\s*\/Page\b(?!s)/g);
  if (pageObjects && pageObjects.length > 0) return pageObjects.length;
  const counts = [...text.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  return counts.length > 0 ? Math.max(...counts) : 0;
}

async function downloadPng(page: Page, trigger: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 45_000 }), trigger()]);
  return saveDownload(download);
}

test.describe("되돌리기·다시 실행", () => {
  test("버튼과 단축키로 편집을 되돌리고 다시 실행한다", async ({ page }) => {
    const firstName = await startBrand(page);
    const undo = page.getByTestId("undo-button");
    const redo = page.getByTestId("redo-button");
    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();

    // 1) 이름 변경
    await page.locator("#kit-name").fill("구름팝");
    await expect(page.locator(".preview-stage .tbl-mark__name")).toContainText("구름팝");
    await expect(undo).toBeEnabled();
    // 2) 슬로건 추천 클릭
    const chipText = (await page.locator(".chip-suggestion").first().textContent()) ?? "";
    await page.locator(".chip-suggestion").first().click();
    await expect(page.locator("#kit-slogan")).toHaveValue(chipText);

    // 되돌리기 1: 슬로건이 사라진다
    await undo.click();
    await expect(page.locator("#kit-slogan")).toHaveValue("");
    await expect(page.locator(".preview-stage .tbl-mark__slogan")).toHaveCount(0);
    await expect(page.locator("#kit-name")).toHaveValue("구름팝");
    await expect(redo).toBeEnabled();

    // 되돌리기 2: 이름이 원래대로 돌아온다
    await undo.click();
    await expect(page.locator("#kit-name")).toHaveValue(firstName);
    await expect(undo).toBeDisabled();

    // 다시 실행: 이름 변경이 돌아온다
    await redo.click();
    await expect(page.locator("#kit-name")).toHaveValue("구름팝");

    // 단축키: 입력 칸 밖에서 Ctrl+Z → 되돌리기
    await page.locator(".app-header__title").click();
    await page.keyboard.press("Control+z");
    await expect(page.locator("#kit-name")).toHaveValue(firstName);
    // Shift+Ctrl+Z → 다시 실행
    await page.keyboard.press("Control+Shift+z");
    await expect(page.locator("#kit-name")).toHaveValue("구름팝");

    // 입력 칸 안에서는 앱의 되돌리기가 가로채지 않는다
    const nameInput = page.locator("#kit-name");
    await nameInput.focus();
    const before = await page.locator(".preview-stage .tbl-mark__name").textContent();
    await page.keyboard.press("Control+z");
    await expect(page.locator(".preview-stage .tbl-mark__name")).toContainText(before ?? "");
    await waitSaved(page);

    // 새로고침 뒤에도 되돌린 결과가 저장돼 있다
    await page.reload();
    await expect(page.locator("#kit-name")).toHaveValue("구름팝");
    await expect(page.getByTestId("undo-button")).toBeDisabled();
  });
});

test.describe("크게 보기·보기 방식(흑백·색각)", () => {
  test("크게 보기 대화상자와 흑백·색각 미리보기 필터", async ({ page }) => {
    await startBrand(page);
    await openTemplate(page, "poster");
    await page.locator("#poster-title").fill("겨울 별빛 전시회");

    // 크게 보기
    await page.getByTestId("big-preview").click();
    const dialog = page.getByRole("dialog", { name: "포스터 크게 보기" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".big-preview__stage .tbl-template--poster")).toBeVisible();
    const stageEl = dialog.locator(".big-preview__stage .tbl-template--poster");
    // 크게 보기 대화상자는 열린 직후 레이아웃을 한 번 더 계산하므로 크기가 잡힐 때까지 기다린다
    await expect
      .poll(async () => {
        const box = await stageEl.boundingBox();
        return box ? Math.min(box.width, box.height) : 0;
      })
      .toBeGreaterThan(300);
    const stageBox = await stageEl.boundingBox();
    expect(stageBox?.width ?? 0).toBeGreaterThan(300);
    expect(stageBox?.height ?? 0).toBeGreaterThan(400);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    // 흑백
    const viewSelect = page.getByTestId("view-mode");
    await viewSelect.selectOption("grayscale");
    await expect
      .poll(() => page.locator(".preview-scaler").first().evaluate((el) => getComputedStyle(el).filter))
      .toContain("grayscale");
    await expect(page.locator(".preview-view-note")).toBeVisible();
    await expect(page.locator(".preview-view-note")).toContainText("저장·인쇄 파일은 원래 색");

    // 색각(적색약) — SVG 필터 참조
    await viewSelect.selectOption("protanopia");
    await expect
      .poll(() => page.locator(".preview-scaler").first().evaluate((el) => getComputedStyle(el).filter))
      .toContain("tbl-cvd-protanopia");

    // 컬러로 되돌리기
    await viewSelect.selectOption("color");
    await expect(page.locator(".preview-view-note")).toBeHidden();
    await expect
      .poll(() => page.locator(".preview-scaler").first().evaluate((el) => getComputedStyle(el).filter))
      .toBe("none");
  });
});

test.describe("새 템플릿(명함·SNS 스토리·현수막)", () => {
  test("명함 PNG 1800×1080, A4 8장 인쇄(90×54mm)", async ({ page }) => {
    await installPrintStub(page);
    await startBrand(page);
    await openTemplate(page, "card");
    await expect(page.locator(".preview-notes")).toContainText("PNG 1800×1080px");
    await page.locator("#card-line1").fill("010-1234-5678");
    await page.locator("#card-line2").fill("@cloudpop / 2층 3반");
    await expect(page.locator(".preview-stage .tbl-card__info")).toContainText("010-1234-5678");
    await expect(page.locator(".preview-stage .tbl-card__info")).toContainText("@cloudpop / 2층 3반");

    const card = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(card.filename).toMatch(/^tiny-brand_card_\d{8}\.png$/);
    expect(readPng(card.buffer)).toMatchObject({ width: 1800, height: 1080 });

    // 인쇄: A4 1장에 8장
    await page.locator('[data-testid="export-print"]').click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    const logs = await getPrintLog(page);
    expect(logs[0]).toMatchObject({ template: "card", sheets: 1 });
    expect(String(logs[0].text)).toContain("010-1234-5678");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#app")).toBeHidden();
    const boxes = await page.locator("#print-root .card-print-item").evaluateAll((items) =>
      items.map((item) => {
        const r = item.getBoundingClientRect();
        return { w: r.width, h: r.height };
      }),
    );
    expect(boxes).toHaveLength(8);
    for (const box of boxes) {
      expect(box.w).toBeCloseTo(340.16, 0);
      expect(box.h).toBeCloseTo(204.09, 0);
    }
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
    await page.emulateMedia({ media: "screen" });
  });

  test("포스터 QR·프로그램, SNS 스토리 1080×1920, 현수막 3200×800", async ({ page }) => {
    await startBrand(page);
    // 포스터: 제목·링크·프로그램
    await openTemplate(page, "poster");
    await page.locator("#poster-title").fill("겨울 별빛 전시회");
    await expect(page.locator(".preview-stage .tbl-poster__qr svg")).toHaveCount(0);
    // 잘못된 링크
    const linkInput = page.locator("#poster-link");
    await linkInput.fill("example.com");
    await linkInput.blur();
    await expect(page.locator("#poster-link-error")).toContainText("http:// 또는 https://");
    await expect(page.locator(".preview-notes")).toContainText("QR 코드를 넣지 않아요");
    await expect(page.locator(".preview-stage .tbl-poster__qr svg")).toHaveCount(0);
    // 올바른 링크
    await linkInput.fill("https://example.com/invite");
    await linkInput.blur();
    await expect(page.locator("#poster-link-error")).toBeHidden();
    await expect(page.locator(".preview-stage .tbl-poster__qr svg")).toHaveCount(1);
    // 프로그램(줄바꿈)
    const scheduleInput = page.locator("#poster-schedule");
    await scheduleInput.fill("1시 팝콘 체험\n2시 그림 그리기\n3시 마무리 공연");
    await scheduleInput.blur();
    await expect(page.locator(".preview-stage .tbl-poster__schedule-row")).toHaveCount(3);
    await expect(page.locator(".preview-stage .tbl-poster__schedule")).toContainText("2시 그림 그리기");
    // 나머지 항목도 채워 두면 ‘비어 있는 항목’ 확인 없이 저장된다
    await page.locator("#poster-intro").fill("우리 반이 만든 그림과 공예를 모았어요.");
    await page.locator("#poster-date").fill("12월 30일~1월 5일");
    await page.locator("#poster-time").fill("오전 10시~오후 4시");
    await page.locator("#poster-place").fill("2층 어울림홀");
    await page.locator("#poster-place").blur();

    // SNS 스토리: 포스터 입력을 그대로 사용
    await openTemplate(page, "story");
    await expect(page.locator(".preview-stage .tbl-template--story")).toContainText("겨울 별빛 전시회");
    await expect(page.locator(".preview-stage .tbl-story__qr svg")).toHaveCount(1);
    await expect(page.locator(".preview-stage .tbl-story__schedule-row")).toHaveCount(3);
    const story = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(story.filename).toMatch(/^tiny-brand_story_\d{8}\.png$/);
    expect(readPng(story.buffer)).toMatchObject({ width: 1080, height: 1920 });
    // 스토리는 인쇄 버튼이 없다
    await expect(page.locator('[data-testid="export-print"]')).toBeHidden();

    // 현수막
    await openTemplate(page, "banner");
    const banner = await downloadPng(page, async () => {
      await page.locator('[data-testid="export-png"]').click();
    });
    expect(banner.filename).toMatch(/^tiny-brand_banner_\d{8}\.png$/);
    expect(readPng(banner.buffer)).toMatchObject({ width: 3200, height: 800 });
    await expect(page.locator('[data-testid="export-print"]')).toBeHidden();
  });
});

test.describe("메뉴 분류·대표 메뉴 강조·브랜드 기획서·비교 보드", () => {
  test("메뉴 분류 머리글과 대표 메뉴 강조형", async ({ page }) => {
    await startBrand(page);
    await openTemplate(page, "menu");
    const menuScope = '[data-template-options="menu"]';
    // 기본 메뉴 3개에 분류 넣기
    await page.locator("#menu-1-category").fill("음료");
    await page.locator("#menu-2-category").fill("음료");
    await page.locator("#menu-3-category").fill("디저트");
    await page.locator("#menu-1-name").fill("구름 소다");
    await page.locator("#menu-3-name").fill("팝콘 케이크");
    await expect(page.locator(".preview-stage .tbl-menu__category")).toHaveCount(2);
    await expect(page.locator(".preview-stage .tbl-menu__category").nth(0)).toContainText("음료");
    await expect(page.locator(".preview-stage .tbl-menu__category").nth(1)).toContainText("디저트");

    // 대표 메뉴 강조형
    await page.locator(`${menuScope} .segmented__item`, { hasText: "대표 메뉴 강조" }).click();
    await expect(page.locator(".preview-stage .tbl-menu__hero")).toBeVisible();
    await expect(page.locator(".preview-stage .tbl-menu__hero")).toContainText("대표 메뉴");
    await expect(page.locator(".preview-stage .tbl-menu__hero")).toContainText("구름 소다");
    // 대표 메뉴(음료)와 같은 분류인 2번은 머리글 없이, 디저트만 머리글
    await expect(page.locator(".preview-stage .tbl-menu__category")).toHaveCount(1);
    await expect(page.locator(".preview-stage .tbl-menu__category")).toContainText("디저트");

    // 카드형은 분류 머리글 없이 카드만
    await page.locator(`${menuScope} .segmented__item`, { hasText: "카드형" }).click();
    await expect(page.locator(".preview-stage .tbl-menu__category")).toHaveCount(0);
    await expect(page.locator(".preview-stage .tbl-menu__card")).toHaveCount(3);
  });

  test("브랜드 기획서 입력 · 가이드 카드 한 줄 · 워크시트 인쇄", async ({ page }) => {
    await installPrintStub(page);
    await startBrand(page);
    const nameReason = "키워드 팝콘과 구름이 한눈에 떠올라서";
    const lookReason = "노란색과 동글동글한 글씨로 귀여운 느낌을 주고 싶어서";
    const remember = "한입에 쏙, 구름처럼 가벼운 팝콘";
    await page.locator("#story-nameReason").fill(nameReason);
    await page.locator("#story-lookReason").fill(lookReason);
    await page.locator("#story-remember").fill(remember);

    await openTemplate(page, "guide");
    await expect(page.locator(".preview-stage .tbl-template--guide")).toContainText(`기억할 한 가지: ${remember}`);

    await page.getByTestId("print-worksheet").click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    const logs = await getPrintLog(page);
    expect(logs[0]).toMatchObject({ template: "worksheet", sheets: 1 });
    const text = String(logs[0].text);
    for (const piece of ["브랜드 기획서", "1. 이름을 고른 이유", nameReason, lookReason, remember, "스스로 점검해요", "상표 검색으로 이름 중복을 확인했나요?"]) {
      expect(text).toContain(piece);
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#app")).toBeHidden();
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
    await page.emulateMedia({ media: "screen" });

    // 새로고침 후에도 기획서 내용이 유지된다
    await waitSaved(page);
    await page.reload();
    await expect(page.locator("#story-nameReason")).toHaveValue(nameReason);
    await expect(page.locator("#story-remember")).toHaveValue(remember);
  });

  test("모둠 비교 보드: 2~4개 선택, 5번째 제한, A4 인쇄", async ({ page }) => {
    await installPrintStub(page);
    const base = 1_700_000_000_000;
    const projects = Array.from({ length: 5 }, (_, i) => ({
      id: `seed-${i}`,
      name: `모둠 ${i + 1} 브랜드`,
      createdAt: base + i * 1000,
      updatedAt: base + i * 1000,
      useCase: i % 2 === 0 ? "foodCafe" : "clubExhibit",
      keywords: ["팝콘", "구름"],
      tone: ["cute", "clean", "fun", "traditional", "cute"][i],
      slogan: `모둠 ${i + 1}의 슬로건`,
    }));
    await seedProject(page, projects[4]);
    // seedProject는 첫 프로젝트 1개만 심으므로 나머지를 직접 채운다
    await page.evaluate((list) => {
      localStorage.setItem("tiny-brand-lab:v1:projects", JSON.stringify(list));
    }, projects);
    await page.goto("/");
    await page.reload();
    await expect(page.locator(".brand-card")).toHaveCount(5);

    await page.getByTestId("compare-board").click();
    const dialog = page.getByRole("dialog", { name: "모둠 비교 보드" });
    await expect(dialog).toBeVisible();
    // 최근 수정순 상위 2개가 미리 선택된다
    await expect(dialog.locator(".compare-count")).toContainText("2 / 4 선택됨");
    await expect(dialog.locator(".tbl-compare-tile")).toHaveCount(2);

    const checkboxes = dialog.locator(".compare-option input");
    // 3번째, 4번째 선택
    for (let i = 0; i < 5; i += 1) {
      if (!(await checkboxes.nth(i).isChecked())) {
        await checkboxes.nth(i).check();
        if ((await dialog.locator(".tbl-compare-tile").count()) >= 4) break;
      }
    }
    await expect(dialog.locator(".tbl-compare-tile")).toHaveCount(4);
    await expect(dialog.locator(".compare-count")).toContainText("4 / 4 선택됨");
    // 5번째를 고르면 막히고 안내가 뜬다
    for (let i = 0; i < 5; i += 1) {
      if (!(await checkboxes.nth(i).isChecked())) {
        await checkboxes.nth(i).click();
        break;
      }
    }
    await expect(page.locator(".toast")).toContainText("4개까지");
    await expect(dialog.locator(".tbl-compare-tile")).toHaveCount(4);

    // 하나를 빼면 3개 (가장 최근 브랜드는 남긴다)
    await checkboxes.nth(3).uncheck();
    await expect(dialog.locator(".tbl-compare-tile")).toHaveCount(3);
    await expect(dialog.locator(".compare-count")).toContainText("3 / 4 선택됨");

    // A4 인쇄
    await dialog.getByTestId("print-compare").click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    const logs = await getPrintLog(page);
    expect(logs[0]).toMatchObject({ template: "compare", sheets: 1 });
    const text = String(logs[0].text);
    expect(text).toContain("우리 모둠 브랜드 비교");
    expect(text).toContain("모둠 5 브랜드");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#overlay-root")).toBeHidden();
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    expect(pdfPageCount(pdf)).toBe(1);
    await page.emulateMedia({ media: "screen" });
  });
});

test.describe("전체 백업과 저장 상한 안내", () => {
  test("전체 내보내기 → 전체 삭제 → 전체 가져오기 왕복, 잘못된 백업 안내", async ({ page }) => {
    await startBrand(page, { k1: "팝콘", k2: "구름", tone: "귀여움" });
    await page.locator("#kit-name").fill("구름팝");
    await waitSaved(page);
    await startBrand(page, { k1: "커피", k2: "빵", tone: "단정" });
    await page.locator("#kit-name").fill("커피빵");
    await waitSaved(page);
    await page.locator(".app-header__back").click();
    await expect(page.locator(".brand-card")).toHaveCount(2);

    // 전체 내보내기
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("export-backup").click(),
    ]);
    const backup = await saveDownload(download);
    expect(backup.filename).toMatch(/^tiny-brand-lab_backup_\d{8}\.json$/);
    const parsed = JSON.parse(backup.buffer.toString("utf8"));
    expect(parsed.format).toBe("tiny-brand-lab-backup");
    expect(parsed.version).toBe(1);
    expect(parsed.projects.map((p: { name: string }) => p.name).sort()).toEqual(["구름팝", "커피빵"]);
    const oldIds = parsed.projects.map((p: { id: string }) => p.id);

    // 전체 삭제
    await page.getByTestId("clear-all").click();
    await page.getByRole("dialog", { name: "전체 삭제할까요?" }).getByRole("button", { name: "전체 삭제" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(0);

    // 잘못된 백업: 형식 오류
    await page.setInputFiles("#import-backup-input", {
      name: "wrong.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ format: "tiny-brand-lab", version: 1, projects: [] })),
    });
    const errorDialog = page.getByRole("dialog", { name: "가져오지 못했어요" });
    await expect(errorDialog).toBeVisible();
    await expect(errorDialog).toContainText("백업");
    await errorDialog.getByRole("button", { name: "확인" }).click();

    // 올바른 백업 가져오기
    await page.setInputFiles("#import-backup-input", {
      name: backup.filename,
      mimeType: "application/json",
      buffer: backup.buffer,
    });
    const confirm = page.getByRole("dialog", { name: "백업으로 바꿀까요?" });
    await expect(confirm).toBeVisible();
    await expect(confirm).toContainText("브랜드 2개");
    await confirm.getByRole("button", { name: "백업으로 바꾸기" }).click();
    await expect(page.locator(".brand-card")).toHaveCount(2);
    const names = await page.locator(".brand-card__name").allTextContents();
    expect(names.sort()).toEqual(["구름팝", "커피빵"]);
    await expect.poll(async () => page.locator(".section-count").textContent()).toBe("(2 / 10)");
    // 새 ID가 발급된다
    await page.waitForTimeout(700);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("tiny-brand-lab:v1:projects") ?? "[]"));
    expect(stored).toHaveLength(2);
    for (const project of stored) expect(oldIds).not.toContain(project.id);
  });

  test("브랜드가 10개면 홈에 저장 상한 안내가 보인다", async ({ page }) => {
    const base = 1_700_000_000_000;
    const projects = Array.from({ length: 10 }, (_, i) => ({
      id: `full-${i}`,
      name: `가득찬 ${i + 1}`,
      createdAt: base + i * 1000,
      updatedAt: base + i * 1000,
    }));
    await page.addInitScript((list) => {
      if (!localStorage.getItem("tiny-brand-lab:v1:projects")) {
        localStorage.setItem("tiny-brand-lab:v1:projects", JSON.stringify(list));
      }
    }, projects);
    await page.goto("/");
    await expect(page.locator(".brand-card")).toHaveCount(10);
    const banner = page.getByTestId("limit-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("브랜드가 가득 찼어요 (10 / 10)");
    await expect(banner).toContainText("전체 내보내기");
    // 상한 안내에서 바로 전체 내보내기
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      banner.getByRole("button", { name: "전체 내보내기" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^tiny-brand-lab_backup_\d{8}\.json$/);
  });
});

test.describe("오프라인용 글꼴 미리 받기", () => {
  test("설정에서 글꼴 6종을 받은 뒤 오프라인에서 다른 글꼴로 바꾼다", async ({ page, context }) => {
    await page.goto("/");
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            if (!("serviceWorker" in navigator)) return false;
            await navigator.serviceWorker.ready;
            return Boolean(navigator.serviceWorker.controller);
          }),
        { timeout: 20_000 },
      )
      .toBe(true);

    await page.getByRole("button", { name: "설정 열기" }).click();
    const dialog = page.getByRole("dialog", { name: "설정" });
    await expect(dialog).toBeVisible();
    const status = page.getByTestId("offline-font-status");
    await expect(status).toContainText("준비됨");
    await page.getByTestId("prepare-offline-fonts").click();
    await expect(status).toContainText("글꼴 6종이 모두 준비됐어요", { timeout: 40_000 });
    await expect(page.getByTestId("prepare-offline-fonts")).toBeDisabled();
    await page.keyboard.press("Escape");

    // 브랜드를 만들고 오프라인으로 전환
    await startBrand(page);
    await waitSaved(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".kit")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".preview-stage .tbl-template--sign")).toBeVisible();

    // 기본 페어(주아)는 오프라인에서도 그대로
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('400 32px "Jua"')), { timeout: 8000 })
      .toBe(true);
    // 미리 받아 둔 고운바탕으로 바꾼다
    await page.locator(".font-option", { hasText: "고운바탕" }).click();
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('400 32px "Gowun Batang"')), { timeout: 8000 })
      .toBe(true);
    await expect
      .poll(() =>
        page.locator(".preview-stage .tbl-mark__name").evaluate((el) => getComputedStyle(el).fontFamily),
      )
      .toContain("Gowun Batang");
    await expect(page.locator(".font-status, .field__hint[aria-live]").filter({ hasText: "불러오지 못해" })).toHaveCount(0);
    await context.setOffline(false);
  });
});

test.describe("모바일(390×844) 미니 미리보기", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("미리보기가 화면 밖으로 나가면 미니 미리보기가 뜨고 눌러서 돌아온다", async ({ page }) => {
    await startBrand(page);
    const mini = page.getByTestId("mini-preview");
    await expect(mini).toBeHidden();

    // 아래쪽 설정으로 스크롤해 메인 미리보기를 화면 밖으로 보낸다
    await page.locator("#kit-slogan").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 300));
    await expect(mini).toBeVisible();
    await expect(mini.locator(".mini-preview__frame .tbl-template--sign")).toBeVisible();
    await expect(mini.locator(".mini-preview__title")).toHaveText("간판");

    // 미리보기로 돌아가기
    await mini.getByRole("button", { name: "미리보기로" }).click();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeLessThan(400);
    await expect(mini).toBeHidden({ timeout: 5000 });

    // 템플릿을 바꾸면 미니 미리보기도 바뀐다
    await page.locator("#tab-menu").click();
    await expect(page.locator(".preview-stage .tbl-template--menu")).toBeVisible();
    await page.locator("#menu-note").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(mini).toBeVisible();
    await expect(mini.locator(".mini-preview__title")).toHaveText("메뉴판");
    await expect(mini.locator(".mini-preview__frame .tbl-template--menu")).toBeVisible();
  });
});
