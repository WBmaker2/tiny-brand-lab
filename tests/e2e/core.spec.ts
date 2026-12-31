import { expect, test } from "@playwright/test";
import {
  choosePalette,
  getPrintLog,
  installPrintStub,
  openTemplate,
  startBrand,
  waitSaved,
} from "./helpers";

test.describe("홈·설정·이름 후보", () => {
  test("홈 → 설정 → 이름 후보 5개 → 다른 느낌 보기 → 직접 정하기(차단어 오류) → 후보 선택 → 편집 화면 → 새로고침 유지", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "브랜드 간판 연구소" })).toBeVisible();
    await expect(page.getByText("이름 후보는 아이디어용이에요")).toBeVisible();
    await expect(page.getByText("아직 만든 브랜드가 없어요")).toBeVisible();

    // 설정 화면
    await page.getByTestId("new-brand").click();
    await expect(page.getByTestId("make-names")).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(5 + 4); // 업종 5 + 분위기 4
    await expect(page.locator(".tag-chip")).toHaveCount(40);
    await page.locator(".radio-card", { hasText: "음식점·카페" }).click();
    await page.locator('.tag-chip[data-tag="커피"]').click();
    await page.locator('.tag-chip[data-tag="빵"]').click();
    await expect(page.locator('.tag-chip[data-tag="커피"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#keyword-1")).toHaveValue("커피");
    await expect(page.locator("#keyword-2")).toHaveValue("빵");
    // 태그 다시 누르면 빠진다
    await page.locator('.tag-chip[data-tag="커피"]').click();
    await expect(page.locator("#keyword-1")).toHaveValue("");
    await page.locator('.tag-chip[data-tag="커피"]').click();
    await page.locator(".radio-card", { hasText: "단정" }).click();

    // 이름 후보
    await page.getByTestId("make-names").click();
    await expect(page).toHaveURL(/#\/names$/);
    await expect(page.locator("#candidate-list .candidate-card")).toHaveCount(5);
    await expect(page.getByTestId("variant-label")).toHaveText("변형 1 / 31");
    const firstNames = await page.locator(".candidate-card__name").allTextContents();
    expect(firstNames.length).toBe(5);
    expect(firstNames.includes("커피빵")).toBe(true);
    await expect(page.locator(".tag-static").first()).toHaveText("#커피");
    await expect(page.locator(".tag-static").nth(2)).toHaveText("단정");

    // 다른 느낌 보기
    await page.getByTestId("next-variant").click();
    await expect(page.getByTestId("variant-label")).toHaveText("변형 2 / 31");
    await expect(page.locator("#candidate-list .candidate-card")).toHaveCount(5);
    await expect
      .poll(async () => (await page.locator(".candidate-card__name").allTextContents()).join("|"))
      .not.toBe(firstNames.join("|"));
    await expect(page.locator('[data-testid="kit-live"], [aria-live="polite"]').filter({ hasText: "새 이름 후보 5개" })).toBeAttached();
    expect(await page.locator("#candidate-list").evaluate((el) => el.tagName)).toBe("OL");

    // 직접 정하기: 차단어 → 오류, 정상 이름 → 편집 화면
    await page.locator("#custom-name").fill("스타벅스");
    await page.getByTestId("use-custom-name").click();
    await expect(page.locator("#custom-name-error")).toContainText("다른 이름을 생각해 보세요");
    await expect(page.locator("#custom-name")).toHaveAttribute("aria-invalid", "true");
    await expect(page).toHaveURL(/#\/names$/);

    await page.locator("#custom-name").fill("별그림  공방");
    await page.getByTestId("use-custom-name").click();
    await expect(page).toHaveURL(/#\/kit\//);
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.locator(".app-header__title")).toHaveText("별그림 공방");
    await expect(page.locator("#kit-name")).toHaveValue("별그림 공방");
    await expect(page.locator(".preview-stage .tbl-mark__name")).toContainText("별그림 공방");
    await waitSaved(page);

    // 새로고침 후 유지
    await page.reload();
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.locator(".app-header__title")).toHaveText("별그림 공방");
    await expect(page.locator("#kit-name")).toHaveValue("별그림 공방");
    await expect(page.locator(".preview-stage .tbl-template--sign")).toBeVisible();

    // 홈 목록에 남아 있다
    await page.locator(".app-header__back").click();
    await expect(page.locator(".home")).toBeVisible();
    await expect(page.locator(".brand-card")).toHaveCount(1);
    await expect(page.locator(".section-count")).toHaveText("(1 / 10)");
    await expect(page.locator(".brand-card__name")).toHaveText("별그림 공방");
    await expect(page.locator(".template-chip")).toHaveCount(8);
    // 최근 템플릿으로 바로 열기
    await page.locator(".template-chip", { hasText: "로고 카드" }).click();
    await expect(page.locator(".preview-stage .tbl-template--logo")).toBeVisible();
  });

  test("직접 입력 키워드·검증·뒤로 가기 초안 유지", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("new-brand").click();
    await page.getByTestId("make-names").click();
    await expect(page.locator(".form-error")).toBeVisible();
    await expect(page.locator("#keyword-1-error")).toContainText("키워드를 입력해 주세요");
    await expect(page).toHaveURL(/#\/setup$/);

    // 기호는 걸러지고 글자 수가 표시된다
    await page.locator("#keyword-1").fill("팝콘!");
    await expect(page.locator("#keyword-1")).toHaveValue("팝콘");
    await page.locator("#keyword-1").fill("");
    await page.locator("#keyword-1").pressSequentially("coffee!");
    await expect(page.locator("#keyword-1")).toHaveValue("coffee");
    await expect(page.locator("#keyword-1")).toHaveAttribute("maxlength", "6");
    await page.locator("#keyword-2").fill("별");
    await page.locator(".radio-card", { hasText: "전통" }).click();
    await page.getByTestId("make-names").click();
    await expect(page).toHaveURL(/#\/names$/);
    await expect(page.locator(".candidate-card")).toHaveCount(5);

    // 설정으로 돌아가면 입력이 남아 있다
    await page.locator(".names-back a").click();
    await expect(page.locator("#keyword-1")).toHaveValue("coffee");
    await expect(page.locator("#keyword-2")).toHaveValue("별");
    await expect(page.locator(".radio-card", { hasText: "전통" }).locator("input")).toBeChecked();

    // 초안이 없는 새 탭에서 이름 후보 화면을 열면 설정으로 돌아간다 (초안은 sessionStorage에만 있음)
    const freshTab = await page.context().newPage();
    await freshTab.goto("/#/names");
    await expect(freshTab.locator(".setup")).toBeVisible();
    await expect(freshTab).toHaveURL(/#\/setup$/);
    await expect(freshTab.locator("#keyword-1")).toHaveValue("");
    await freshTab.close();
  });
});

test.describe("브랜드 키트 편집", () => {
  test("컨트롤을 바꾸면 미리보기가 바로 갱신되고 새로고침 후에도 유지된다", async ({ page }) => {
    const firstName = await startBrand(page, { useCase: "학급 가게·축제 부스" });
    await expect(page.locator(".save-status")).toHaveText(/저장 (중…|됨 ✓)/);

    // 대비 배지·미리보기 요약
    await expect(page.getByTestId("contrast-badge")).toContainText("AA 통과");
    await expect(page.locator(".preview-stage")).toHaveAttribute("role", "img");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", new RegExp(`^간판 미리보기: ${firstName}`));

    // 이름
    await page.locator("#kit-name").fill("구름팝");
    await expect(page.locator(".app-header__title")).toHaveText("구름팝");
    await expect(page.locator(".preview-stage .tbl-mark__name")).toContainText("구름팝");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^간판 미리보기: 구름팝/);
    await waitSaved(page);

    // 슬로건 추천
    const chip = page.locator(".chip-suggestion").first();
    const chipText = (await chip.textContent()) ?? "";
    await chip.click();
    await expect(page.locator("#kit-slogan")).toHaveValue(chipText);
    await expect(page.locator(".preview-stage .tbl-mark__slogan")).toContainText(chipText);
    // 직접 입력
    await page.locator("#kit-slogan").fill("매일 한 조각 행복");
    await expect(page.locator(".preview-stage .tbl-mark__slogan")).toContainText("매일 한 조각 행복");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /매일 한 조각 행복/);

    // 팔레트
    await choosePalette(page, "숲속 공방");
    await expect(page.locator(".preview-stage .tbl-template")).toHaveCSS("background-color", "rgb(244, 241, 230)");
    await expect(page.locator(".palette-option--active").first()).toContainText("숲속 공방");
    await expect(page.getByTestId("contrast-badge")).toContainText("AA 통과");
    await expect(page.getByTestId("contrast-banner")).toHaveCount(0);

    // 폰트: 유쾌(검은고딕 + 고운돋움)
    await page.locator(".font-option", { hasText: "검은고딕 + 고운돋움" }).click();
    await expect(page.locator('input[name="kit-font"][value="fun"]')).toBeChecked();
    await expect
      .poll(async () => page.evaluate(() => document.fonts.check('400 32px "Black Han Sans"')), { timeout: 8000 })
      .toBe(true);
    await expect
      .poll(async () => (await page.locator(".preview-stage .tbl-mark__name").evaluate((el) => getComputedStyle(el).fontFamily)))
      .toContain("Black Han Sans");

    // 심볼: 별 + 크게 + 물방울 배지 + 글자색
    await page.locator('.icon-option[data-symbol="star"]').click();
    await expect(page.locator(".preview-stage .tbl-mark .tbl-symbol svg")).toHaveCount(1);
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^간판 미리보기: 구름팝/);

    // 워드마크 배치: 이름만
    await page.locator(".segmented__item", { hasText: "이름만" }).click();
    await expect(page.locator(".preview-stage .tbl-mark .tbl-symbol")).toHaveCount(0);
    await page.locator(".segmented__item", { hasText: "세로형 (심볼 위, 이름 아래)" }).click();
    await expect(page.locator(".preview-stage .tbl-mark .tbl-symbol")).toHaveCount(1);
    await expect(page.locator(".preview-stage .tbl-mark")).toHaveCSS("flex-direction", "column");

    // 패턴: 점
    await page.locator(".segmented__item", { hasText: "점" }).click();
    await expect
      .poll(async () => page.locator(".preview-stage .tbl-template").evaluate((el) => getComputedStyle(el).backgroundImage))
      .toContain("radial-gradient");
    // 간판 정렬: 중앙
    await page.locator('[data-template-options="sign"] .segmented__item', { hasText: "중앙 정렬" }).click();
    await expect(page.locator(".preview-stage .tbl-sign__content")).toHaveCSS("justify-content", "center");

    await waitSaved(page);
    await page.reload();
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.locator("#kit-name")).toHaveValue("구름팝");
    await expect(page.locator("#kit-slogan")).toHaveValue("매일 한 조각 행복");
    await expect(page.locator('input[name="kit-font"][value="fun"]')).toBeChecked();
    await expect(page.locator(".palette-option--active").first()).toContainText("숲속 공방");
    await expect(page.locator(".preview-stage .tbl-mark__name")).toContainText("구름팝");
    await expect(page.locator(".preview-stage .tbl-mark .tbl-symbol")).toHaveCount(1);
    await expect(page.locator(".preview-stage .tbl-mark")).toHaveCSS("flex-direction", "column");
    await expect(page.locator("#kit-symbol-search")).toHaveValue("");
    await expect(page.locator(".template-tab--active")).toContainText("간판");
  });

  test("대비 경고·고치기, 경고를 무시하고 저장할 때 확인 모달", async ({ page }) => {
    await startBrand(page);

    // 레몬 축제: 글자/배경 대비 1.39:1
    await choosePalette(page, "레몬 축제");
    const banner = page.getByTestId("contrast-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("대비가 낮아요");
    await expect(banner).toContainText("1.39:1");
    await expect(page.getByTestId("contrast-badge")).toContainText("기준 미달");

    // 고치기
    await page.getByTestId("fix-contrast").click();
    await expect(banner).toHaveCount(0);
    await expect(page.getByTestId("contrast-badge")).toContainText("AA 통과");
    await expect(page.locator(".palette-custom-status")).toContainText("내가 만든 팔레트");
    const fixedText = await page.locator("#custom-color-text-hex").inputValue();
    expect(fixedText).not.toBe("#f2d64b");
    await expect.poll(async () => page.locator('[data-testid="kit-live"]').textContent()).toContain("고치기");
    await expect.poll(async () => page.locator('[data-testid="kit-live"]').textContent()).toContain("되었어요");

    // 다시 저대비 팔레트를 고르면 경고가 돌아온다
    await choosePalette(page, "레몬 축제");
    await expect(banner).toBeVisible();

    // 무시하고 저장: 취소하면 저장되지 않는다
    await page.locator('[data-testid="export-png"]').click();
    const dialog = page.getByRole("dialog", { name: "대비가 낮아요" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "돌아가기" }).click();
    await expect(dialog).toHaveCount(0);

    // 이대로 저장 → PNG 다운로드, 확인 상태가 저장된다
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 30_000 }),
      (async () => {
        await page.locator('[data-testid="export-png"]').click();
        const dialog2 = page.getByRole("dialog", { name: "대비가 낮아요" });
        await expect(dialog2).toBeVisible();
        await dialog2.getByRole("button", { name: "이대로 저장" }).click();
      })(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^tiny-brand_sign_\d{8}\.png$/);
    await waitSaved(page);

    // 두 번째 저장부터는 확인 모달 없이 바로 저장된다
    const [download2] = await Promise.all([
      page.waitForEvent("download", { timeout: 30_000 }),
      page.locator('[data-testid="export-png"]').click(),
    ]);
    expect(download2.suggestedFilename()).toMatch(/^tiny-brand_sign_\d{8}\.png$/);
    await expect(page.getByRole("dialog", { name: "대비가 낮아요" })).toHaveCount(0);

    // 팔레트를 다시 바꾸면 확인 상태가 풀린다
    await choosePalette(page, "버터 팝콘");
    await choosePalette(page, "레몬 축제");
    await expect(banner).toBeVisible();
    await page.locator('[data-testid="export-png"]').click();
    await expect(page.getByRole("dialog", { name: "대비가 낮아요" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "대비가 낮아요" })).toHaveCount(0);
  });

  test("템플릿 탭 5개 전환·로고 카드 설정·가이드 카드 내용", async ({ page }) => {
    await startBrand(page);
    const firstName = await page.locator("#kit-name").inputValue();
    await page.locator(".chip-suggestion").first().click();

    // 간판: PNG만
    await expect(page.locator('[data-testid="export-png"]')).toBeVisible();
    await expect(page.locator('[data-testid="export-print"]')).toBeHidden();

    // 로고 카드
    await openTemplate(page, "logo");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^로고 카드 미리보기/);
    await expect(page.locator('[data-testid="export-png"]')).toBeVisible();
    await expect(page.locator('[data-testid="export-print"]')).toBeHidden();
    await expect(page.locator('.preview-stage .tbl-template--logo')).toHaveCSS("background-color", "rgb(255, 246, 224)");

    await page.locator(".segmented__item", { hasText: "투명 (PNG)" }).click();
    await expect(page.locator(".preview-stage")).toHaveClass(/preview-stage--checker/);
    await expect(page.locator(".preview-stage .tbl-template--logo")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(page.locator(".preview-notes")).toContainText("배경이 투명한 PNG");
    await expect(page.locator(".preview-notes")).toContainText("PNG 1080×1080px");
    await page.locator(".segmented__item", { hasText: "2048×2048" }).click();
    await expect(page.locator(".preview-notes")).toContainText("PNG 2048×2048px");

    // 심볼만
    await page.locator(".segmented__item", { hasText: "심볼만" }).click();
    await expect(page.locator(".preview-stage .tbl-mark")).toHaveCount(0);
    await expect(page.locator(".preview-stage .tbl-symbol")).toHaveCount(1);
    await page.locator(".segmented__item", { hasText: /^심볼 \+ 이름$/ }).click();
    await page.locator(".segmented__item", { hasText: "배경 있음" }).click();
    await expect(page.locator(".preview-stage")).not.toHaveClass(/preview-stage--checker/);

    // 메뉴판: PNG + 인쇄
    await openTemplate(page, "menu");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^메뉴판 미리보기/);
    await expect(page.locator('[data-testid="export-png"]')).toBeVisible();
    await expect(page.locator('[data-testid="export-print"]')).toBeVisible();
    await expect(page.locator("[data-template-options='menu']")).toBeVisible();
    await expect(page.locator("[data-template-options='sign']")).toBeHidden();
    const menuText = await page.locator(".preview-stage .tbl-template--menu").textContent();
    expect(menuText).toContain("대표 메뉴");
    expect(menuText).toContain("추천");

    // 포스터
    await openTemplate(page, "poster");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^포스터 미리보기: 제목 없음/);
    await expect(page.locator(".preview-notes")).toContainText("행사 제목을 입력해 주세요");
    await expect(page.locator('[data-testid="export-print"]')).toBeDisabled();

    // 브랜드 가이드: 인쇄만
    await openTemplate(page, "guide");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^브랜드 가이드 카드 미리보기/);
    await expect(page.locator('[data-testid="export-png"]')).toBeHidden();
    await expect(page.locator('[data-testid="export-print"]')).toBeVisible();
    const guideText = await page.locator(".preview-stage .tbl-template--guide").textContent();
    expect(guideText).toContain(`${firstName} · 브랜드 가이드`);
    expect(guideText).toContain("가로형 로고");
    expect(guideText).toContain("세로형 로고");
    expect(guideText).toContain("사용 팁");
    expect(guideText).toContain("OFL");
    expect(guideText).toContain("상표 검색");
    const guideHtml = await page.locator(".preview-stage .tbl-template--guide").innerHTML();
    for (const hex of ["#f4a261", "#e76f51", "#2a7f74", "#fff6e0", "#3a2a1a"]) {
      expect(guideHtml).toContain(hex);
    }
  });

  test("메뉴판: 메뉴 추가·삭제·순서 변경(키보드)·가격 정리·8개 제한", async ({ page }) => {
    await startBrand(page);
    await openTemplate(page, "menu");
    const rows = page.locator(".menu-item");
    await expect(rows).toHaveCount(3);
    await expect(page.locator(".menu-status")).toContainText("메뉴 3개");

    // 추가 → 새 이름 입력으로 포커스 이동
    await page.getByTestId("add-menu-item").click();
    await expect(rows).toHaveCount(4);
    await expect(page.locator("#menu-4-name")).toBeFocused();
    await page.keyboard.type("초코 머핀");
    // 가격: 5,000 입력 후 포커스가 빠지면 5000으로 정리, 미리보기는 5,000원
    const price4 = page.locator("#menu-4-price");
    await price4.fill("5,000");
    await price4.blur();
    await expect(price4).toHaveValue("5000");
    await expect(page.locator(".preview-stage .tbl-template--menu")).toContainText("초코 머핀");
    await expect(page.locator(".preview-stage .tbl-template--menu")).toContainText("5,000원");
    // 잘못된 가격은 오류 안내
    await price4.fill("공짜");
    await price4.blur();
    await expect(page.locator("#menu-4-price-error")).toHaveText("숫자 또는 ‘문의’");
    await expect(price4).toHaveAttribute("aria-invalid", "true");
    await price4.fill("문의");
    await price4.blur();
    await expect(page.locator("#menu-4-price-error")).toBeHidden();

    // 8개까지 추가, 9번째는 막힌다
    for (let i = 0; i < 4; i += 1) {
      await page.getByTestId("add-menu-item").click();
    }
    await expect(rows).toHaveCount(8);
    await expect(page.getByTestId("add-menu-item")).toBeDisabled();
    await expect(page.locator(".menu-status")).toContainText("8개까지");
    // 빈 이름이 있어 저장이 막히고 이유가 보인다
    await expect(page.locator('[data-testid="export-png"]')).toBeDisabled();
    await expect(page.locator(".preview-notes")).toContainText("이름을 입력해 주세요");

    // 새로 추가한 메뉴 이름 채우기
    for (let i = 5; i <= 8; i += 1) {
      await page.locator(`#menu-${i}-name`).fill(`메뉴 ${i}`);
    }
    await expect(page.locator('[data-testid="export-png"]')).toBeEnabled();
    await expect(page.locator('[data-testid="export-print"]')).toBeEnabled();

    // 삭제 (마지막 메뉴)
    await rows.nth(7).locator('[data-action="delete"]').click();
    await expect(rows).toHaveCount(7);
    await expect(page.getByTestId("add-menu-item")).toBeEnabled();
    await expect(page.getByTestId("add-menu-item")).toBeFocused();
    await expect(page.locator(".menu-item legend").last()).toHaveText("메뉴 7");

    // 키보드로 순서 바꾸기: 첫 번째 메뉴를 아래로
    const firstNameValue = await page.locator(".menu-item__name-input").nth(0).inputValue();
    const secondNameValue = await page.locator(".menu-item__name-input").nth(1).inputValue();
    const downBtn = rows.nth(0).locator('[data-action="down"]');
    await downBtn.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".menu-item__name-input").nth(0)).toHaveValue(secondNameValue);
    await expect(page.locator(".menu-item__name-input").nth(1)).toHaveValue(firstNameValue);
    await expect(rows.nth(1).locator('[data-action="down"]')).toBeFocused();
    await expect(page.locator(".preview-stage .tbl-template--menu")).toContainText(secondNameValue);

    // 카드형 배치
    await page.locator(".segmented__item", { hasText: "카드형" }).click();
    await expect(page.locator(".preview-stage .tbl-menu__cards")).toBeVisible();
    await expect(page.locator(".preview-stage .tbl-menu__card")).toHaveCount(7);
    // 하단 안내문
    await page.locator("#menu-note").fill("주문은 카운터에서 도와드려요.");
    await expect(page.locator(".preview-stage .tbl-menu__note")).toContainText("주문은 카운터에서 도와드려요.");

    // 3개 미만이면 미리보기에 안내가 뜨고 저장이 막힌다
    for (let i = 0; i < 5; i += 1) {
      await rows.nth(0).locator('[data-action="delete"]').click();
    }
    await expect(rows).toHaveCount(2);
    await expect(page.locator(".menu-status")).toContainText("3개 이상 필요해요");
    await expect(page.locator(".preview-stage .tbl-menu__notice")).toContainText("3개 이상");
    await expect(page.locator('[data-testid="export-print"]')).toBeDisabled();
  });

  test("포스터: 제목 필수·빈 항목 안내·배치 변형·인쇄", async ({ page }) => {
    await installPrintStub(page);
    await startBrand(page);
    await openTemplate(page, "poster");

    await expect(page.locator('[data-testid="export-print"]')).toBeDisabled();
    await expect(page.locator(".preview-notes")).toContainText("행사 제목을 입력해 주세요");
    await expect(page.locator(".preview-stage .tbl-poster__title")).toHaveText("행사 제목");

    await page.locator("#poster-title").fill("겨울 별빛 전시회");
    await expect(page.locator(".preview-stage .tbl-poster__title")).toContainText("겨울 별빛 전시회");
    await expect(page.locator(".preview-stage")).toHaveAttribute("aria-label", /^포스터 미리보기: 겨울 별빛 전시회/);
    await expect(page.locator('[data-testid="export-print"]')).toBeEnabled();
    await expect(page.locator(".preview-notes")).toContainText("비어 있어서 빠지는 항목: 한 줄 소개, 날짜, 시간, 장소");

    await page.locator("#poster-date").fill("12월 30일~1월 5일");
    await page.locator("#poster-place").fill("2층 어울림홀");
    await page.locator("#poster-intro").fill("우리 반이 만든 그림과 공예를 모았어요.");
    await expect(page.locator(".preview-stage .tbl-poster__info")).toContainText("12월 30일~1월 5일");
    await expect(page.locator(".preview-stage .tbl-poster__info")).toContainText("2층 어울림홀");
    await expect(page.locator(".preview-stage .tbl-poster__intro")).toContainText("그림과 공예");
    await expect(page.locator(".preview-notes")).toContainText("시간");

    // 위쪽 띠 배치
    await page.locator(".segmented__item", { hasText: "위쪽 띠" }).click();
    await expect(page.locator(".preview-stage .tbl-poster__band")).toBeVisible();
    await expect(page.locator(".preview-stage .tbl-poster__info-card")).toBeVisible();

    // 인쇄: 빈 항목(시간) 확인 모달 → 계속 → 인쇄 호출
    await page.locator('[data-testid="export-print"]').click();
    const emptyDialog = page.getByRole("dialog", { name: "비어 있는 항목이 있어요" });
    await expect(emptyDialog).toBeVisible();
    await expect(emptyDialog).toContainText("시간");
    await emptyDialog.getByRole("button", { name: "이대로 계속" }).click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    const logs = await getPrintLog(page);
    expect(logs[0].template).toBe("poster");
    expect(logs[0].sheets).toBe(1);
    expect(logs[0].printing).toBe("poster");
    expect(String(logs[0].text)).toContain("겨울 별빛 전시회");
    expect(String(logs[0].text)).toContain("2층 어울림홀");
    expect(String(logs[0].text)).toContain("우리 반이 만든 그림과 공예를 모았어요.");
    expect(String(logs[0].text)).toContain("12월 30일~1월 5일");
  });
});
