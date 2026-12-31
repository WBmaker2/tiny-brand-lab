import { describe, expect, it } from "vitest";
import {
  applyProjectPatch,
  createProjectFromDraft,
  defaultMenuItems,
} from "../../src/domain/brand";
import { getPaletteById } from "../../src/domain/palette";
import {
  A4_PNG_PIXEL_RATIO,
  checkExport,
  getTemplate,
  isValidPosterLink,
  LOGO_HD_PIXEL_RATIO,
  MENU_MAX_ITEMS,
  menuIssues,
  pngFilename,
  posterScheduleLines,
  TEMPLATE_IDS,
  TEMPLATES,
} from "../../src/domain/templates";
import type { BrandProject, MenuItem } from "../../src/domain/types";

function project(overrides: Partial<BrandProject> = {}): BrandProject {
  const base = createProjectFromDraft(
    { useCase: "classShop", keywords: ["팝콘", "구름"], tone: "cute", variant: 0 },
    "구름팝",
    "generated",
    { now: 1000, id: "b-1" },
  );
  return { ...base, ...overrides };
}

function menuItem(i: number, overrides: Partial<MenuItem> = {}): MenuItem {
  return { id: `m${i}`, name: `메뉴 ${i}`, category: "", price: "5000", description: "설명", badge: "", ...overrides };
}

describe("템플릿 메타 5종", () => {
  it("8종이 모두 정의되어 있다", () => {
    expect(TEMPLATE_IDS).toEqual(["sign", "logo", "menu", "poster", "guide", "card", "story", "banner"]);
    for (const id of TEMPLATE_IDS) {
      const meta = TEMPLATES[id];
      expect(meta.id).toBe(id);
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.width).toBeGreaterThan(0);
      expect(meta.height).toBeGreaterThan(0);
    }
  });

  it("크기와 PNG 배율이 설계와 맞는다", () => {
    expect(getTemplate("sign")).toMatchObject({ width: 1200, height: 400, pngPixelRatio: 2 });
    expect(Math.round(1200 * 2)).toBe(2400);
    expect(Math.round(400 * 2)).toBe(800);

    const logo = getTemplate("logo");
    expect(logo).toMatchObject({ width: 1080, height: 1080 });
    expect(Math.round(1080 * logo.pngPixelRatio!)).toBe(2048);
    expect(logo.pngPixelRatio).toBeCloseTo(LOGO_HD_PIXEL_RATIO, 10);

    const menu = getTemplate("menu");
    expect(menu).toMatchObject({ width: 794, height: 1123, printable: true });
    expect(Math.round(menu.width * menu.pngPixelRatio!)).toBe(1240);
    expect(Math.round(menu.height * menu.pngPixelRatio!)).toBe(1754);
    expect(menu.pngPixelRatio).toBeCloseTo(A4_PNG_PIXEL_RATIO, 10);

    expect(getTemplate("poster")).toMatchObject({ width: 794, height: 1123, printable: true });
    expect(getTemplate("guide")).toMatchObject({ width: 794, height: 1123, printable: true, pngPixelRatio: null });
  });
});

describe("checkExport", () => {
  it("간판·로고는 PNG로 저장할 수 있다", () => {
    expect(checkExport(project(), "sign", "png").ok).toBe(true);
    expect(checkExport(project(), "logo", "png").ok).toBe(true);
  });

  it("가이드 카드는 PNG를 막고 인쇄만 허용한다", () => {
    const png = checkExport(project(), "guide", "png");
    expect(png.ok).toBe(false);
    expect(png.reason).toContain("인쇄");
    expect(checkExport(project(), "guide", "print").ok).toBe(true);
  });

  it("간판·로고는 인쇄하지 않는다", () => {
    expect(checkExport(project(), "sign", "print").ok).toBe(false);
    expect(checkExport(project(), "logo", "print").ok).toBe(false);
  });

  it("메뉴판은 메뉴가 3개 미만이면 막고 이유를 알려 준다", () => {
    const two = project({ menuItems: [menuItem(1), menuItem(2)] });
    const result = checkExport(two, "menu", "print");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("3개 이상");
    expect(checkExport(project({ menuItems: [menuItem(1), menuItem(2), menuItem(3)] }), "menu", "print").ok).toBe(true);
  });

  it("메뉴 이름·가격이 잘못되면 막는다", () => {
    const noName = project({ menuItems: [menuItem(1, { name: "  " }), menuItem(2), menuItem(3)] });
    expect(checkExport(noName, "menu", "png").ok).toBe(false);
    const badPrice = project({ menuItems: [menuItem(1), menuItem(2), menuItem(3, { price: "공짜" })] });
    const result = checkExport(badPrice, "menu", "png");
    expect(result.ok).toBe(false);
    expect(result.reason).toContain("가격");
  });

  it("메뉴는 8개를 넘길 수 없다 (menuIssues)", () => {
    const many = project({ menuItems: Array.from({ length: 9 }, (_, i) => menuItem(i + 1)) });
    expect(many.menuItems.length).toBeGreaterThan(MENU_MAX_ITEMS);
    expect(menuIssues(many).some((issue) => issue.includes("8개까지"))).toBe(true);
    const descriptions = project({
      menuItems: [menuItem(1, { description: "가".repeat(31) }), menuItem(2), menuItem(3)],
    });
    expect(menuIssues(descriptions).some((issue) => issue.includes("설명"))).toBe(true);
  });

  it("포스터는 행사 제목이 필요하고, 빈 선택 항목은 안내만 한다", () => {
    const base = project();
    const noTitle = project({ poster: { ...base.poster, eventTitle: "" } });
    const blocked = checkExport(noTitle, "poster", "print");
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toContain("행사 제목");

    const onlyTitle = project({
      poster: { ...base.poster, eventTitle: "겨울 전시회", date: "12월 30일" },
    });
    const ok = checkExport(onlyTitle, "poster", "print");
    expect(ok.ok).toBe(true);
    expect(ok.notices.join(" ")).toContain("한 줄 소개");
    expect(ok.notices.join(" ")).toContain("시간");
    expect(ok.notices.join(" ")).not.toContain("날짜");
  });

  it("스토리·명함·현수막 규격과 검사 규칙", () => {
    expect(getTemplate("card")).toMatchObject({ width: 900, height: 540, pngPixelRatio: 2, printable: true });
    expect(getTemplate("story")).toMatchObject({ width: 1080, height: 1920, pngPixelRatio: 1, printable: false });
    expect(getTemplate("banner")).toMatchObject({ width: 1600, height: 400, pngPixelRatio: 2, printable: false });
    expect(Math.round(900 * 2)).toBe(1800);
    expect(Math.round(540 * 2)).toBe(1080);
    expect(Math.round(1600 * 2)).toBe(3200);

    const base = project();
    // 스토리도 행사 제목이 필요하다
    const noTitle = project({ poster: { ...base.poster, eventTitle: "" } });
    const storyBlocked = checkExport(noTitle, "story", "png");
    expect(storyBlocked.ok).toBe(false);
    expect(storyBlocked.reason).toContain("행사 제목");
    expect(checkExport(project({ poster: { ...base.poster, eventTitle: "겨울 전시" } }), "story", "png").ok).toBe(true);
    // 스토리는 인쇄 불가, 명함은 PNG·인쇄 모두 가능
    expect(checkExport(base, "story", "print").ok).toBe(false);
    expect(checkExport(base, "card", "png").ok).toBe(true);
    expect(checkExport(base, "card", "print").ok).toBe(true);
    expect(checkExport(base, "banner", "png").ok).toBe(true);
    expect(checkExport(base, "banner", "print").ok).toBe(false);
  });

  it("QR 링크와 프로그램 줄 나누기", () => {
    expect(isValidPosterLink("https://example.com/a")).toBe(true);
    expect(isValidPosterLink("http://example.com")).toBe(true);
    expect(isValidPosterLink("example.com")).toBe(false);
    expect(isValidPosterLink("javascript:alert(1)")).toBe(false);
    expect(isValidPosterLink("https://a b.com")).toBe(false);
    expect(posterScheduleLines("1시 팝콘 체험\n\n2시 그림  \n3시 공연")).toEqual([
      "1시 팝콘 체험",
      "2시 그림",
      "3시 공연",
    ]);
    const seven = Array.from({ length: 9 }, (_, i) => `${i + 1}시`).join("\n");
    expect(posterScheduleLines(seven)).toHaveLength(6);
  });

  it("대비가 낮으면 확인이 필요하고, 확인했거나 경고를 끄면 필요 없다", () => {
    const lemon = getPaletteById("lemon-festival")!;
    const low = project({ paletteId: lemon.id, customPalette: { ...lemon.tokens }, contrastAcknowledged: false });
    expect(checkExport(low, "sign", "png").needsContrastConfirm).toBe(true);
    expect(checkExport(low, "guide", "print").needsContrastConfirm).toBe(true);
    expect(checkExport(low, "sign", "png", { contrastWarnings: false }).needsContrastConfirm).toBe(false);
    expect(checkExport({ ...low, contrastAcknowledged: true }, "sign", "png").needsContrastConfirm).toBe(false);
    expect(checkExport(project(), "sign", "png").needsContrastConfirm).toBe(false);
  });

  it("고치기로 대비를 통과시키면 확인이 필요 없다", () => {
    const lemon = getPaletteById("lemon-festival")!;
    let low = project({ paletteId: lemon.id, customPalette: { ...lemon.tokens } });
    low = applyProjectPatch(
      low,
      { paletteId: null, customPalette: { ...lemon.tokens, text: "#7a6a10" } },
      1500,
    );
    expect(checkExport(low, "sign", "png").needsContrastConfirm).toBe(false);
  });
});

describe("pngFilename", () => {
  it("tiny-brand_{template}_{YYYYMMDD}.png 형식", () => {
    expect(pngFilename("sign", "20261230")).toBe("tiny-brand_sign_20261230.png");
    expect(pngFilename("logo", "20261230")).toBe("tiny-brand_logo_20261230.png");
    expect(pngFilename("menu", "20261230")).toBe("tiny-brand_menu_20261230.png");
  });
});

describe("기본 메뉴", () => {
  it("기본값 3개는 유효한 메뉴판을 이룬다", () => {
    const base = createProjectFromDraft(
      { useCase: "foodCafe", keywords: ["커피", "빵"], tone: "clean", variant: 0 },
      "커피빵",
      "custom",
    );
    expect(base.menuItems.map((i) => i.id)).toEqual(defaultMenuItems().map((i) => i.id));
    expect(menuIssues(base)).toEqual([]);
  });
});
