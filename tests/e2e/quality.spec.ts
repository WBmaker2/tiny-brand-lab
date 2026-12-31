import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  choosePalette,
  getPrintLog,
  installPrintStub,
  measureTemplateOverflow,
  openTemplate,
  readPng,
  saveDownload,
  seedProject,
  startBrand,
  waitSaved,
} from "./helpers";

const cut = (base: string, length: number): string =>
  base.repeat(Math.ceil(length / base.length)).slice(0, length);

const SCHEDULE = [1, 2, 3, 4, 5, 6]
  .map((hour) => cut(`${hour}시 팝콘을 만들고 그림을 그리고 전시를 준비해요`, 30))
  .join("\n");

const LONG_PROJECT = {
  id: "b-long",
  createdAt: 1_700_000_000_000,
  updatedAt: 1_700_000_000_000,
  stage: "kit",
  useCase: "classShop",
  keywords: ["팝콘", "구름"],
  tone: "cute",
  variant: 0,
  name: cut("구름팝콘별그림공방스튜디오", 12),
  nameSource: "custom",
  slogan: cut("구름처럼 가벼운 팝콘 한입 그리고 매일 한 조각 행복한 우리 가게", 30),
  paletteId: "butter-popcorn",
  customPalette: {
    primary: "#f4a261",
    secondary: "#e76f51",
    accent: "#2a7f74",
    background: "#fff6e0",
    text: "#3a2a1a",
  },
  fontPair: "cute",
  symbol: { id: "popcorn", size: "lg", badge: "drop", colorToken: "accent" },
  layout: "horizontal",
  backgroundPattern: "dots",
  contrastAcknowledged: true,
  activeTemplate: "sign",
  menuItems: Array.from({ length: 8 }, (_, i) => ({
    id: `menu-${i + 1}`,
    name: cut(`메뉴${i + 1}가나다라마바사아자차카타`, 20),
    category: ["음료", "음료", "디저트", "디저트", "간식", "간식", "기타", "기타"][i],
    price: String(12000 + i * 1500),
    description: cut("바삭하고 고소한 버터 팝콘과 달콤한 카라멜이 어우러진 인기 메뉴", 30),
    badge: i % 3 === 0 ? "추천" : i % 3 === 1 ? "인기" : "",
  })),
  menuNote: cut("가격은 사정에 따라 달라질 수 있으며 단체 주문은 미리 문의해 주세요. 포장 가능!", 60),
  poster: {
    eventTitle: cut("겨울 별빛 아래에서 만나는 우리 반 그림과 공예 전시회", 30),
    intro: cut("우리 반 친구들이 한 학기 동안 만든 그림, 공예, 사진 작품을 한자리에 모았습니다. 가족과 친구를 모두 초대해요.", 80),
    date: cut("2026년 12월 30일(수)부터 2027년 1월 5일(화)까지", 30),
    time: cut("매일 오전 10시부터 오후 4시 30분까지 관람", 30),
    place: cut("2층 어울림홀과 1층 복도 전시 공간", 30),
    link: "https://wbmaker2.github.io/tiny-brand-lab/",
    schedule: SCHEDULE,
  },
  story: {
    nameReason: cut("키워드 팝콘과 구름이 한눈에 떠올라서 이 이름을 골랐어요 그리고 부르기 쉬워요", 80),
    lookReason: cut("노란색과 동글동글한 글씨 익살스러운 심볼로 귀여운 느낌을 주고 싶었어요", 80),
    remember: cut("한입에 쏙 구름처럼 가벼운 팝콘 한 조각의 행복을 기억해 주세요", 80),
  },
  cardInfo: {
    line1: cut("010-1234-5678", 30),
    line2: cut("@cloudpop 2층 3반 어울림홀", 30),
  },
  signAlign: "left",
  logoMode: "full",
  logoTransparent: false,
  logoPngSize: "1080",
  menuLayout: "classic",
  posterLayout: "center",
};

async function settlePreview(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => window.setTimeout(() => resolve(), 30)),
        );
      }),
  );
}

async function assertNoOverflow(page: Page, label: string): Promise<void> {
  await settlePreview(page);
  const result = await measureTemplateOverflow(page, ".preview-stage .tbl-template");
  expect(result.scrollOverflow, `${label}: 넘침 ${JSON.stringify(result.outside)}`).toBe(false);
  expect(result.outside, `${label}: 템플릿 밖 텍스트`).toEqual([]);
  expect(result.truncated, `${label}: "…"로 잘림`).toBe(false);
  await expect(page.locator(".preview-note--warn"), `${label}: 경고 안내`).toHaveCount(0);
}

test.describe("최대 길이 텍스트 넘침 검사", () => {
  test("이름 12자·슬로건 30자·메뉴 8개·포스터·기획서 최대 길이에서 템플릿 8종이 넘치지 않는다", async ({
    page,
  }) => {
    // 픽스처 길이 확인
    expect([...LONG_PROJECT.name]).toHaveLength(12);
    expect([...LONG_PROJECT.slogan]).toHaveLength(30);
    expect(LONG_PROJECT.menuItems).toHaveLength(8);
    for (const item of LONG_PROJECT.menuItems) {
      expect([...item.name]).toHaveLength(20);
      expect([...item.description]).toHaveLength(30);
    }
    expect([...LONG_PROJECT.poster.eventTitle]).toHaveLength(30);
    expect([...LONG_PROJECT.poster.intro]).toHaveLength(80);
    expect([...LONG_PROJECT.poster.date]).toHaveLength(30);
    expect([...LONG_PROJECT.poster.schedule]).toHaveLength(185);
    expect(LONG_PROJECT.poster.schedule.split("\n")).toHaveLength(6);
    expect([...LONG_PROJECT.menuNote]).toHaveLength(60);
    expect([...LONG_PROJECT.story.nameReason]).toHaveLength(80);
    expect([...LONG_PROJECT.cardInfo.line1]).toHaveLength(30);

    await seedProject(page, LONG_PROJECT);
    const scope = (id: string) => `[data-template-options="${id}"]`;

    // 간판: 좌측(기본) → 중앙 → 세로형 → 이름만 → 다시 가로형
    await assertNoOverflow(page, "간판(좌측·가로형·심볼 크게·물방울)");
    await page.locator(`${scope("sign")} .segmented__item`, { hasText: "중앙 정렬" }).click();
    await assertNoOverflow(page, "간판(중앙·가로형)");
    await page.locator(".segmented__item", { hasText: "세로형 (심볼 위, 이름 아래)" }).click();
    await assertNoOverflow(page, "간판(세로형)");
    await page.locator(".segmented__item", { hasText: "이름만" }).click();
    await assertNoOverflow(page, "간판(이름만)");
    await page.locator(".segmented__item", { hasText: "가로형 (심볼 + 이름)" }).click();

    // 로고 카드: 가로형 → 세로형 → 심볼만 → 투명
    await openTemplate(page, "logo");
    await assertNoOverflow(page, "로고 카드(가로형)");
    await page.locator(".segmented__item", { hasText: "세로형 (심볼 위, 이름 아래)" }).click();
    await assertNoOverflow(page, "로고 카드(세로형)");
    await page.locator(".segmented__item", { hasText: "투명 (PNG)" }).click();
    await assertNoOverflow(page, "로고 카드(세로형·투명)");
    await page.locator(".segmented__item", { hasText: /^심볼만$/ }).click();
    await assertNoOverflow(page, "로고 카드(심볼만)");
    await page.locator(".segmented__item", { hasText: /^심볼 \+ 이름$/ }).click();
    await page.locator(".segmented__item", { hasText: "가로형 (심볼 + 이름)" }).click();

    // 명함: 좌측 → 중앙
    await openTemplate(page, "card");
    await assertNoOverflow(page, "명함(좌측)");
    await page.locator(`${scope("card")} .segmented__item`, { hasText: "중앙 정렬" }).click();
    await assertNoOverflow(page, "명함(중앙)");

    // 메뉴판: 목록형(분류) → 카드형 → 대표 메뉴 강조(분류)
    await openTemplate(page, "menu");
    await assertNoOverflow(page, "메뉴판(목록형·분류·8개)");
    await expect(page.locator(".preview-stage .tbl-menu__category")).toHaveCount(4);
    await page.locator(`${scope("menu")} .segmented__item`, { hasText: "카드형" }).click();
    await assertNoOverflow(page, "메뉴판(카드형·8개)");
    await page.locator(`${scope("menu")} .segmented__item`, { hasText: "대표 메뉴 강조" }).click();
    await assertNoOverflow(page, "메뉴판(대표 메뉴 강조·분류·8개)");
    await expect(page.locator(".preview-stage .tbl-menu__hero")).toBeVisible();

    // 포스터: 가운데 → 위쪽 띠 (QR·프로그램 6줄 포함)
    await openTemplate(page, "poster");
    await assertNoOverflow(page, "포스터(가운데·QR·프로그램)");
    await expect(page.locator(".preview-stage .tbl-poster__qr svg")).toHaveCount(1);
    await expect(page.locator(".preview-stage .tbl-poster__schedule-row")).toHaveCount(6);
    await expect(page.locator(".preview-stage .tbl-poster__info-row")).toHaveCount(3);
    await page.locator(`${scope("poster")} .segmented__item`, { hasText: "위쪽 띠" }).click();
    await assertNoOverflow(page, "포스터(위쪽 띠·QR·프로그램)");
    await expect(page.locator(".preview-stage .tbl-poster__qr svg")).toHaveCount(1);

    // SNS 스토리
    await openTemplate(page, "story");
    await assertNoOverflow(page, "SNS 스토리");
    await expect(page.locator(".preview-stage .tbl-story__qr svg")).toHaveCount(1);
    await expect(page.locator(".preview-stage .tbl-story__schedule-row")).toHaveCount(6);

    // 현수막: 좌측 → 중앙
    await openTemplate(page, "banner");
    await assertNoOverflow(page, "현수막(좌측)");
    await page.locator(`${scope("banner")} .segmented__item`, { hasText: "중앙 정렬" }).click();
    await assertNoOverflow(page, "현수막(중앙)");

    // 브랜드 가이드 카드(기억할 한 가지 포함)
    await openTemplate(page, "guide");
    await assertNoOverflow(page, "브랜드 가이드 카드");
    await expect(page.locator(".preview-stage")).toContainText("기억할 한 가지");

    // 굵고 넓은 글꼴 3종으로 바꿔도 8종 모두 넘치지 않는다
    for (const [pairLabel, family] of [
      ["검은고딕 + 고운돋움", "Black Han Sans"],
      ["도현 + 고운돋움", "Do Hyeon"],
      ["고운바탕", "Gowun Batang"],
    ] as const) {
      await page.locator(".font-option", { hasText: pairLabel }).click();
      await expect
        .poll(() => page.evaluate((f) => document.fonts.check(`400 32px "${f}"`), family), { timeout: 10_000 })
        .toBe(true);
      for (const id of ["sign", "logo", "card", "menu", "poster", "story", "banner", "guide"]) {
        await openTemplate(page, id);
        await assertNoOverflow(page, `${id}(${pairLabel})`);
      }
    }
  });
});

test.describe("오프라인·CSP·외부 요청", () => {
  test("폰트 캐시 후 오프라인에서 새로고침·편집·PNG·인쇄가 동작하고 외부 요청·CSP 위반이 0건이다", async ({
    page,
    context,
  }) => {
    await installPrintStub(page);
    await page.addInitScript(() => {
      const w = window as unknown as { __csp: string[] };
      w.__csp = [];
      document.addEventListener("securitypolicyviolation", (event) => {
        w.__csp.push(`${event.violatedDirective} ${event.blockedURI}`);
      });
    });
    const origin = "http://localhost:4173";
    const external: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (!url.startsWith(origin) && !url.startsWith("data:") && !url.startsWith("blob:")) {
        external.push(url);
      }
    });
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

    // 첫 방문: 서비스 워커가 설치·활성되어 페이지를 제어할 때까지 기다린다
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

    // 이제 브랜드를 만든다 → 폰트 요청이 서비스 워커를 거쳐 런타임 캐시에 들어간다
    const name = await startBrand(page);
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('400 32px "Jua"')), { timeout: 8000 })
      .toBe(true);
    await page.locator(".chip-suggestion").first().click();
    await waitSaved(page);
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            let count = 0;
            for (const key of await caches.keys()) {
              const cache = await caches.open(key);
              count += (await cache.keys()).filter(
                (request) => request.url.includes("/fonts/") && request.url.endsWith(".woff2"),
              ).length;
            }
            return count;
          }),
        { timeout: 15_000 },
      )
      .toBeGreaterThanOrEqual(1);

    // ── 오프라인 전환 ─────────────────────────────────────
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".kit")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#kit-name")).toHaveValue(name);
    await expect(page.locator(".preview-stage .tbl-template--sign")).toBeVisible();
    // 폰트도 캐시에서 불러온다
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('400 32px "Jua"')), { timeout: 8000 })
      .toBe(true);
    // 편집·자동 저장
    await page.locator("#kit-slogan").fill("오프라인에서도 저장돼요");
    await expect(page.locator(".preview-stage .tbl-mark__slogan")).toContainText("오프라인에서도 저장돼요");
    await waitSaved(page);
    // PNG 저장
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 45_000 }),
      page.locator('[data-testid="export-png"]').click(),
    ]);
    const png = await saveDownload(download);
    expect(png.filename).toMatch(/^tiny-brand_sign_\d{8}\.png$/);
    expect(readPng(png.buffer)).toMatchObject({ width: 2400, height: 800 });
    // 인쇄
    await openTemplate(page, "menu");
    await page.locator('[data-testid="export-print"]').click();
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    expect((await getPrintLog(page))[0]).toMatchObject({ template: "menu", sheets: 1 });

    // 외부 요청 0건 · CSP 위반 0건 · 실패한 리소스 없음
    expect(external).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(consoleErrors.filter((text) => /Content Security Policy|Refused to/i.test(text))).toEqual([]);
    expect(consoleErrors.filter((text) => /Failed to load resource/i.test(text))).toEqual([]);
    await context.setOffline(false);
  });
});

async function expectNoSeriousA11yViolations(page: Page, label: string): Promise<void> {
  // 색 전환 애니메이션 중간 상태를 검사하지 않도록 잠깐 기다린다
  await page.waitForTimeout(220);
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  const summary = serious.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
  expect(summary, `${label} 접근성 위반`).toEqual([]);
}

test.describe("접근성(axe)", () => {
  test("홈·설정·이름 후보·편집·설정 대화상자에 치명·심각 위반이 없다", async ({ page }) => {
    await page.goto("/");
    await expectNoSeriousA11yViolations(page, "홈");

    await page.getByRole("button", { name: "설정 열기" }).click();
    await expect(page.getByRole("dialog", { name: "설정" })).toBeVisible();
    await expectNoSeriousA11yViolations(page, "설정 대화상자");
    await page.keyboard.press("Escape");

    await page.getByTestId("new-brand").click();
    await expect(page.getByTestId("make-names")).toBeVisible();
    await expectNoSeriousA11yViolations(page, "브랜드 설정");
    await page.locator('.tag-chip[data-tag="팝콘"]').click();
    await page.locator('.tag-chip[data-tag="구름"]').click();
    await page.getByTestId("make-names").click();
    await expect(page.locator(".candidate-card")).toHaveCount(5);
    await expectNoSeriousA11yViolations(page, "이름 후보");

    await page.locator(".candidate-card__select").first().click();
    await expect(page.locator(".preview-stage .tbl-template--sign")).toBeVisible();
    await expectNoSeriousA11yViolations(page, "브랜드 키트(간판)");

    await openTemplate(page, "menu");
    await expectNoSeriousA11yViolations(page, "브랜드 키트(메뉴판)");
    await openTemplate(page, "poster");
    await expectNoSeriousA11yViolations(page, "브랜드 키트(포스터)");
    await openTemplate(page, "guide");
    await expectNoSeriousA11yViolations(page, "브랜드 키트(가이드)");
    await openTemplate(page, "card");
    await expectNoSeriousA11yViolations(page, "브랜드 키트(명함)");
    await openTemplate(page, "story");
    await expectNoSeriousA11yViolations(page, "브랜드 키트(SNS 스토리)");
    await openTemplate(page, "banner");
    await expectNoSeriousA11yViolations(page, "브랜드 키트(현수막)");
    // 가이드 카드(로그·팁·라이선스 문구 포함)
    await openTemplate(page, "guide");
  });
});

test.describe("320px 폭 반응형", () => {
  test.use({ viewport: { width: 320, height: 720 } });

  test("홈·설정·후보·편집 화면이 가로 스크롤 없이 세로로 쌓여 조작된다", async ({ page }) => {
    const noHorizontalScroll = async (label: string) => {
      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - window.innerWidth,
        body: document.body.scrollWidth - window.innerWidth,
      }));
      expect(overflow.doc, `${label} 가로 넘침`).toBeLessThanOrEqual(1);
      expect(overflow.body, `${label} 가로 넘침`).toBeLessThanOrEqual(1);
    };

    await page.goto("/");
    await expect(page.getByTestId("new-brand")).toBeVisible();
    await noHorizontalScroll("홈");
    await expect(page.locator(".app-header__inner")).toBeVisible();

    await page.getByTestId("new-brand").click();
    await expect(page.getByTestId("make-names")).toBeVisible();
    await noHorizontalScroll("브랜드 설정");
    await page.locator('.tag-chip[data-tag="팝콘"]').click();
    await page.locator('.tag-chip[data-tag="구름"]').click();
    await page.getByTestId("make-names").click();
    await expect(page.locator(".candidate-card")).toHaveCount(5);
    await noHorizontalScroll("이름 후보");
    // 선택 버튼이 카드 전체 너비로 보인다
    const selectBox = await page.locator(".candidate-card__select").first().boundingBox();
    expect(selectBox?.width ?? 0).toBeGreaterThan(240);

    await page.locator(".candidate-card__select").first().click();
    await expect(page.locator(".preview-stage .tbl-template--sign")).toBeVisible();
    await noHorizontalScroll("브랜드 키트(간판)");
    // 템플릿 탭은 가로로 스크롤되는 한 줄
    const tabs = await page.locator(".template-tabs").evaluate((el) => ({
      overflowX: getComputedStyle(el).overflowX,
      direction: getComputedStyle(el).flexDirection,
    }));
    expect(tabs.overflowX).toBe("auto");
    expect(tabs.direction).toBe("row");

    for (const id of ["logo", "menu", "poster", "guide"]) {
      await openTemplate(page, id);
      await noHorizontalScroll(`브랜드 키트(${id})`);
    }
    // 메뉴 추가·편집도 320px에서 가로 스크롤이 없다
    await openTemplate(page, "menu");
    await page.getByTestId("add-menu-item").click();
    await noHorizontalScroll("메뉴 편집");

    // 모달도 화면 안에 들어온다
    await page.locator(".app-header__back").click();
    await page.getByRole("button", { name: "설정 열기" }).click();
    const dialog = page.getByRole("dialog", { name: "설정" });
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
    await noHorizontalScroll("설정 대화상자");
  });
});

async function tabUntil(page: Page, selector: string, maxPresses = 220): Promise<void> {
  for (let i = 0; i < maxPresses; i += 1) {
    await page.keyboard.press("Tab");
    const matched = await page.evaluate((sel) => {
      const active = document.activeElement as HTMLElement | null;
      return Boolean(active && (active.matches(sel) || active.closest(sel)));
    }, selector);
    if (matched) return;
  }
  throw new Error(`Tab으로 찾지 못했어요: ${selector}`);
}

test.describe("키보드 전용 흐름", () => {
  test("키보드만으로 설정 → 이름 선택 → 템플릿 전환 → 인쇄까지 할 수 있다", async ({ page }) => {
    await installPrintStub(page);
    await page.goto("/");
    await expect(page.getByTestId("new-brand")).toBeVisible();

    await tabUntil(page, '[data-testid="new-brand"]');
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("make-names")).toBeVisible();

    // 업종: Tab으로 첫 라디오에 닿은 뒤 화살표로 옮긴다
    await tabUntil(page, 'input[name="useCase"]');
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('input[name="useCase"][value="foodCafe"]')).toBeChecked();

    // 키워드 직접 입력
    await tabUntil(page, "#keyword-1");
    await page.keyboard.type("커피");
    await page.keyboard.press("Tab");
    await page.keyboard.type("빵");
    await expect(page.locator("#keyword-2")).toHaveValue("빵");

    // 분위기: 화살표로 단정 선택
    await tabUntil(page, 'input[name="tone"]');
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('input[name="tone"][value="clean"]')).toBeChecked();

    // 이름 후보 만들기 (다음 탭이 제출 버튼)
    await tabUntil(page, '[data-testid="make-names"]');
    await page.keyboard.press("Enter");
    await expect(page.locator("#candidate-list .candidate-card")).toHaveCount(5);
    const chosen = (await page.locator(".candidate-card__name").first().textContent()) ?? "";

    await tabUntil(page, ".candidate-card__select");
    await page.keyboard.press("Enter");
    await expect(page.locator(".kit")).toBeVisible();
    await expect(page.locator(".app-header__title")).toHaveText(chosen);

    // 템플릿 탭: 화살표로 옮긴다 (간판 → 로고 → 메뉴판)
    await tabUntil(page, "#tab-sign");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#tab-logo")).toBeFocused();
    await expect(page.locator(".preview-stage .tbl-template--logo")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#tab-menu")).toBeFocused();
    await expect(page.locator(".preview-stage .tbl-template--menu")).toBeVisible();
    await page.keyboard.press("End");
    await expect(page.locator("#tab-banner")).toBeFocused();
    await expect(page.locator(".preview-stage .tbl-template--banner")).toBeVisible();
    await page.keyboard.press("Home");
    await expect(page.locator("#tab-sign")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(".preview-stage .tbl-template--menu")).toBeVisible();

    // 인쇄 버튼으로 이동해 Enter로 인쇄 대화상자 열기 (메뉴판은 기본 메뉴 3개라 바로 인쇄 가능)
    await tabUntil(page, '[data-testid="export-print"]');
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await getPrintLog(page)).length).toBe(1);
    expect((await getPrintLog(page))[0]).toMatchObject({ template: "menu", sheets: 1 });

    // 모달: Esc로 닫기, Tab 포커스 트랩
    await page.locator(".app-header__back").click();
    await page.getByRole("button", { name: "설정 열기" }).click();
    const dialog = page.getByRole("dialog", { name: "설정" });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
      expect(inside).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    // 포커스가 설정 버튼으로 돌아온다
    await expect(page.getByRole("button", { name: "설정 열기" })).toBeFocused();
  });
});

test.describe("설정", () => {
  test("글자 크기·움직임 줄이기·대비 경고 설정이 저장되고 동작에 반영된다", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "설정 열기" }).click();
    const dialog = page.getByRole("dialog", { name: "설정" });
    await expect(dialog).toBeVisible();

    // 글자 크기: 크게
    await dialog.locator(".choice-pill", { hasText: "크게" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-font-size", "lg");
    // 움직임 줄이기
    await dialog.locator("#settings-reduced-motion").check();
    await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");
    // 대비 경고 끄기
    await dialog.locator("#settings-contrast-warnings").uncheck();
    await dialog.locator(".modal__footer").getByRole("button", { name: "닫기" }).click();
    await expect(dialog).toHaveCount(0);

    // 설정은 새로고침 후에도 유지된다
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-font-size", "lg");
    await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");

    // 움직임 줄이기: 펄스 애니메이션이 꺼진다
    const animation = await page.getByTestId("new-brand").evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toBe("none");

    // 대비 경고 끄기: 저대비 팔레트를 골라도 배너가 뜨지 않고 저장 확인 창도 생략된다
    await startBrand(page);
    await choosePalette(page, "레몬 축제");
    await expect(page.getByTestId("contrast-banner")).toHaveCount(0);
    await expect(page.getByTestId("contrast-badge")).not.toContainText("AA 통과");
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 45_000 }),
      page.locator('[data-testid="export-png"]').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^tiny-brand_sign_\d{8}\.png$/);
    await expect(page.getByRole("dialog", { name: "대비가 낮아요" })).toHaveCount(0);
  });

  test("설정에서 대비 경고를 다시 켜면 경고가 나타난다", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "설정 열기" }).click();
    await page.locator("#settings-contrast-warnings").uncheck();
    await page.keyboard.press("Escape");
    await startBrand(page);
    await choosePalette(page, "레몬 축제");
    await expect(page.getByTestId("contrast-banner")).toHaveCount(0);

    await page.getByRole("button", { name: "설정 열기" }).click();
    await page.locator("#settings-contrast-warnings").check();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("contrast-banner")).toBeVisible();
    await expect(page.getByTestId("contrast-banner")).toContainText("대비가 낮아요");
  });
});
