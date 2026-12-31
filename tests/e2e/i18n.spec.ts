import { expect, test } from "@playwright/test";

const HANGUL = /[가-힣]/;

test.describe("다국어(한국어·English)", () => {
  test("설정에서 English로 바꾸면 홈·이름 후보·키트·가이드 카드가 영어로 보이고 새로고침 후에도 유지된다", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("tbl-i18n-seeded")) {
        sessionStorage.setItem("tbl-i18n-seeded", "1");
      }
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByRole("button", { name: "＋ 새 브랜드 만들기" })).toBeVisible();

    // 설정 → 언어: English
    await page.getByRole("button", { name: "설정 열기" }).click();
    const koDialog = page.getByRole("dialog", { name: "설정" });
    await expect(koDialog).toBeVisible();
    await expect(page.getByTestId("settings-language")).toHaveValue("ko");
    await page.getByTestId("settings-language").selectOption("en");
    await expect(koDialog).toHaveCount(0);

    // 홈이 영어로 다시 그려지고 <html lang="en">
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".app-header__title")).toHaveText("Tiny Brand Lab");
    await expect(page.getByRole("button", { name: "＋ New brand" })).toBeVisible();
    for (const badge of ["5 name ideas", "24 palettes", "6 OFL fonts", "48 symbols", "8 templates"]) {
      await expect(page.locator(".home-hero__badges")).toContainText(badge);
    }
    await expect(page.getByTestId("export-backup")).toContainText("Export all");

    // 새로고침 후에도 영어 유지
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "＋ New brand" })).toBeVisible();

    // 설정 대화상자도 영어
    await page.getByRole("button", { name: "Open settings" }).click();
    const enDialog = page.getByRole("dialog", { name: "Settings" });
    await expect(enDialog).toBeVisible();
    await expect(page.getByTestId("settings-language")).toHaveValue("en");
    await expect(enDialog).toContainText("Download fonts for offline use");
    await enDialog.getByRole("button", { name: "Close" }).click();
    await expect(enDialog).toHaveCount(0);

    // 새 브랜드 설정(영어) → 영문 이름 후보 5개
    await page.getByRole("button", { name: "＋ New brand" }).click();
    await expect(page.locator(".app-header__title")).toHaveText("Brand setup");
    await page.locator("#keyword-1").fill("pop");
    await page.locator("#keyword-2").fill("cloud");
    await page.locator('input[name="tone"][value="cute"]').check();
    await page.getByTestId("make-names").click();

    await expect(page).toHaveURL(/#\/names$/);
    await expect(page.locator(".app-header__title")).toHaveText("5 name ideas");
    const names = await page.locator(".candidate-card__name").allTextContents();
    expect(names).toHaveLength(5);
    for (const name of names) {
      expect(name).not.toMatch(HANGUL);
      expect(name.trim().length).toBeGreaterThanOrEqual(2);
      expect(name.trim().length).toBeLessThanOrEqual(12);
    }
    expect(new Set(names).size).toBe(5);
    const firstFeel = await page.locator(".candidate-card__feel").first().textContent();
    expect(firstFeel ?? "").not.toMatch(HANGUL);

    // 다른 느낌 보기 → 후보가 바뀐다 (같은 언어 안에서 결정적)
    await page.getByTestId("next-variant").click();
    await expect.poll(async () => (await page.locator(".candidate-card__name").allTextContents()).join("|")).not.toBe(names.join("|"));

    // 첫 후보 선택 → 키트(영어)
    const chosen = await page.locator(".candidate-card__name").first().textContent();
    await page.getByTestId("select-candidate").first().click();
    await expect(page).toHaveURL(/#\/kit\//);
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.getByTestId("save-status")).toHaveText("Saved ✓", { timeout: 5000 });
    const tabLabels = await page.locator(".template-tab__label").allTextContents();
    expect(tabLabels).toEqual(["Sign", "Logo Card", "Menu", "Poster", "Brand Guide", "Business Card", "SNS Story", "Banner"]);
    await expect(page.getByTestId("export-png")).toHaveText("Save PNG");
    await expect(page.getByTestId("big-preview")).toHaveText(/Enlarge/);
    await expect(page.locator("#kit-name")).toHaveValue(chosen ?? "");
    await expect(page.locator(".kit")).toContainText("Brand plan");

    // 포스터 패널·미리보기 안내도 영어
    await page.locator("#tab-poster").click();
    await expect(page.locator(".preview-stage .tbl-template--poster")).toBeVisible();
    await expect(page.locator('label[for="poster-title"]')).toContainText("Event title (required)");
    await expect(page.locator('label[for="poster-link"]')).toContainText("QR link (optional)");

    // 메뉴판: 기본 메뉴·안내 문구가 영어
    await page.locator("#tab-menu").click();
    await expect(page.locator(".preview-stage .tbl-template--menu")).toBeVisible();
    await expect(page.locator('label[for="menu-1-name"]')).toHaveText("Name");
    await expect(page.locator(".menu-item").first()).toContainText("Menu item 1");
    await expect(page.locator(".preview-stage .tbl-template--menu")).toContainText("Ask us");

    // 가이드 카드: 제목·구획·사용 팁·면책 문구가 영어
    await page.locator("#tab-guide").click();
    const guide = page.locator(".preview-stage .tbl-template--guide");
    await expect(guide).toBeVisible();
    const guideText = (await guide.textContent()) ?? "";
    expect(guideText).toContain("Brand Guide");
    expect(guideText).toContain("Palette");
    expect(guideText).toContain("Fonts");
    expect(guideText).toContain("Usage tips");
    expect(guideText).not.toContain("브랜드 가이드");
    expect(guideText).not.toContain("사용 팁");

    // 교사 가이드·도움말도 영어
    await page.locator(".app-header__back").click();
    await expect(page.locator(".brand-card")).toHaveCount(1);
    await page.getByTestId("teacher-guide").click();
    const teacher = page.getByRole("dialog", { name: "Teacher Guide" });
    await expect(teacher).toBeVisible();
    await expect(teacher).toContainText("4–6 period project flow");
    await expect(teacher).toContainText("40-minute lesson flow");
    await teacher.getByRole("button", { name: "Close" }).click();

    await page.getByRole("button", { name: "Open help" }).click();
    const help = page.getByRole("dialog", { name: "Help" });
    await expect(help).toBeVisible();
    await expect(help).toContainText("30-minute walkthrough");
    await help.getByRole("button", { name: "Close" }).click();

    // 다시 한국어로 돌아온다
    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByTestId("settings-language").selectOption("ko");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByRole("button", { name: "＋ 새 브랜드 만들기" })).toBeVisible();
  });
});
