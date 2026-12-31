import { describe, expect, it } from "vitest";
import {
  applyProjectPatch,
  cloneProject,
  createEmptyDraft,
  createProjectFromDraft,
  defaultMenuItems,
  findOldestProject,
  formatPrice,
  MAX_PROJECTS,
  normalizeDraft,
  normalizePrice,
  normalizeProject,
  normalizeProjects,
  suggestSymbol,
} from "../../src/domain/brand";
import { contrastRatio, suggestReadableText } from "../../src/domain/contrast";
import { effectiveTokens, firstContrastIssue, getPaletteById, paletteWarnings } from "../../src/domain/palette";
import { suggestSlogans } from "../../src/domain/slogans";
import type { BrandProject, Tone } from "../../src/domain/types";
import { PALETTES } from "../../src/data/palettes";

const draft = {
  useCase: "classShop" as const,
  keywords: ["팝콘", "구름"] as [string, string],
  tone: "cute" as const,
  variant: 0,
};

function makeProject(now = 1000): BrandProject {
  return createProjectFromDraft(draft, "구름팝", "generated", { now, id: "b-test" });
}

describe("createProjectFromDraft", () => {
  it("이름 확정 시 kit 단계 프로젝트를 만든다", () => {
    const project = makeProject();
    expect(project.id).toBe("b-test");
    expect(project.stage).toBe("kit");
    expect(project.name).toBe("구름팝");
    expect(project.nameSource).toBe("generated");
    expect(project.keywords).toEqual(["팝콘", "구름"]);
    expect(project.tone).toBe("cute");
    expect(project.fontPair).toBe("cute");
    expect(project.createdAt).toBe(1000);
    expect(project.updatedAt).toBe(1000);
    expect(project.activeTemplate).toBe("sign");
    expect(project.menuItems).toHaveLength(3);
    expect(project.contrastAcknowledged).toBe(false);
  });

  it("추천 팔레트(읽기 좋은 것)를 기본으로 고른다", () => {
    const project = makeProject();
    const palette = getPaletteById(project.paletteId);
    expect(palette).toBeTruthy();
    expect(contrastRatio(palette!.tokens.text, palette!.tokens.background)).toBeGreaterThanOrEqual(4.5);
    expect(project.customPalette).toEqual(palette!.tokens);
  });

  it("키워드에 맞는 심볼을 골라 준다", () => {
    const project = makeProject();
    expect(project.symbol.id).toBe("popcorn");
    expect(project.symbol.badge).toBe("circle");
    expect(suggestSymbol(["그림", "별"])).not.toBe("none");
    expect(suggestSymbol(["없는낱말", "zzz"])).toBe("none");
  });

  it("직접 정한 이름과 키워드를 정리한다", () => {
    const project = createProjectFromDraft(
      { ...draft, keywords: [" 팝콘! ", "구름"] },
      "  별그림   공방 ",
      "custom",
      { now: 5, id: "b2" },
    );
    expect(project.name).toBe("별그림 공방");
    expect(project.nameSource).toBe("custom");
    expect(project.keywords).toEqual(["팝콘", "구름"]);
  });
});

describe("applyProjectPatch", () => {
  it("updatedAt을 갱신하고 나머지를 바꾼다", () => {
    const project = makeProject(1000);
    const next = applyProjectPatch(project, { activeTemplate: "menu", slogan: "한입, 구름" }, 2000);
    expect(next.updatedAt).toBe(2000);
    expect(next.createdAt).toBe(1000);
    expect(next.activeTemplate).toBe("menu");
    expect(next.slogan).toBe("한입, 구름");
    expect(project.activeTemplate).toBe("sign");
  });

  it("팔레트나 글자/배경색이 바뀌면 contrastAcknowledged를 되돌린다", () => {
    const project = { ...makeProject(), contrastAcknowledged: true };
    const sameColors = applyProjectPatch(project, { layout: "stacked" }, 1500);
    expect(sameColors.contrastAcknowledged).toBe(true);

    const lemon = getPaletteById("lemon-festival")!;
    const changedPalette = applyProjectPatch(
      project,
      { paletteId: lemon.id, customPalette: { ...lemon.tokens } },
      1500,
    );
    expect(changedPalette.contrastAcknowledged).toBe(false);

    const customBg = applyProjectPatch(
      project,
      { paletteId: null, customPalette: { ...effectiveTokens(project), background: "#000000" } },
      1500,
    );
    expect(customBg.contrastAcknowledged).toBe(false);
  });

  it("고치기로 글자색만 바꾸면(대비 통과) 경고 상태가 유지된다", () => {
    const lemon = getPaletteById("lemon-festival")!;
    let project = applyProjectPatch(
      makeProject(),
      { paletteId: lemon.id, customPalette: { ...lemon.tokens } },
      1100,
    );
    expect(project.contrastAcknowledged).toBe(false);
    const fix = paletteWarnings(effectiveTokens(project)).find((i) => i.token === "text")!.suggestion!;
    project = applyProjectPatch(
      project,
      {
        paletteId: null,
        customPalette: { ...effectiveTokens(project), text: fix },
        contrastAcknowledged: false,
      },
      1200,
    );
    expect(firstContrastIssue(effectiveTokens(project))).toBeUndefined();
    expect(contrastRatio(fix, effectiveTokens(project).background)).toBeGreaterThanOrEqual(4.5);
  });

  it("문자열 길이를 제한한다", () => {
    const project = makeProject();
    const next = applyProjectPatch(
      project,
      { slogan: "가".repeat(40), name: "나".repeat(20) },
      1500,
    );
    expect([...next.slogan].length).toBe(30);
    expect([...next.name].length).toBe(12);
  });

  it("메뉴는 8개까지만 저장한다", () => {
    const project = makeProject();
    const items = Array.from({ length: 11 }, (_, i) => ({
      id: `m${i}`,
      name: `메뉴${i}`,
      category: "",
      price: "1000",
      description: "",
      badge: "" as const,
    }));
    const next = applyProjectPatch(project, { menuItems: items }, 1500);
    expect(next.menuItems).toHaveLength(8);
  });
});

describe("cloneProject / findOldestProject", () => {
  it("복제하면 새 ID와 ' 복사' 이름이 붙는다", () => {
    const project = makeProject(1000);
    const copy = cloneProject(project, { now: 5000, id: "b-copy" });
    expect(copy.id).toBe("b-copy");
    expect(copy.name).toBe("구름팝 복사");
    expect(copy.createdAt).toBe(5000);
    expect(copy.updatedAt).toBe(5000);
    expect(copy.slogan).toBe(project.slogan);
    expect(copy.menuItems).not.toBe(project.menuItems);
  });

  it("긴 이름은 12자 안에 들어오게 자른다", () => {
    const project = { ...makeProject(), name: "가나다라마바사아자차카타" };
    const copy = cloneProject(project, { now: 1, id: "x" });
    expect([...copy.name].length).toBe(12);
    expect(copy.name.endsWith(" 복사")).toBe(true);
  });

  it("가장 오래전에 수정한 브랜드를 찾는다", () => {
    const a = { ...makeProject(100), id: "a", updatedAt: 300 };
    const b = { ...makeProject(200), id: "b", updatedAt: 100 };
    const c = { ...makeProject(50), id: "c", updatedAt: 300 };
    expect(findOldestProject([a, b, c])?.id).toBe("b");
    expect(findOldestProject([a, c])?.id).toBe("c");
    expect(findOldestProject([])).toBeUndefined();
    expect(MAX_PROJECTS).toBe(10);
  });
});

describe("normalizeProject / normalizeProjects", () => {
  it("잘못된 값은 null", () => {
    expect(normalizeProject(null)).toBeNull();
    expect(normalizeProject({})).toBeNull();
    expect(normalizeProject({ id: "" })).toBeNull();
    expect(normalizeProject("문자열")).toBeNull();
  });

  it("빠진 필드를 기본값으로 채운다", () => {
    const project = normalizeProject({ id: "b-min", name: "최소" });
    expect(project).not.toBeNull();
    expect(project!.id).toBe("b-min");
    expect(project!.name).toBe("최소");
    expect(project!.tone).toBe("cute");
    expect(project!.useCase).toBe("classShop");
    expect(project!.activeTemplate).toBe("sign");
    expect(project!.menuItems).toHaveLength(3);
    expect(project!.signAlign).toBe("left");
    expect(project!.logoMode).toBe("full");
    expect(project!.posterLayout).toBe("center");
    expect(project!.customPalette.text).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("잘못된 열거형·색·개수를 정리한다", () => {
    const project = normalizeProject({
      id: "b-bad",
      name: "가".repeat(30),
      tone: "nope",
      useCase: "nope",
      paletteId: "nope",
      customPalette: { primary: "red" },
      fontPair: "nope",
      symbol: { id: "nope", size: "huge", badge: "nope", colorToken: "nope" },
      layout: "nope",
      backgroundPattern: "nope",
      activeTemplate: "nope",
      contrastAcknowledged: "yes",
      keywords: ["팝콘", 123],
      variant: 999,
      menuItems: [
        null,
        { name: "메뉴", price: "1000", description: "설명", badge: "추천" },
        ...Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, name: "메뉴", price: "1000" })),
      ],
      poster: { eventTitle: "제목", intro: "가".repeat(200), date: 123 },
    })!;
    expect([...project.name].length).toBe(12);
    expect(project.tone).toBe("cute");
    expect(project.useCase).toBe("classShop");
    expect(project.paletteId).toBeNull();
    expect(project.fontPair).toBe("cute");
    expect(project.symbol.id).toBe("none");
    expect(project.layout).toBe("horizontal");
    expect(project.backgroundPattern).toBe("solid");
    expect(project.activeTemplate).toBe("sign");
    expect(project.contrastAcknowledged).toBe(false);
    expect(project.keywords).toEqual(["팝콘", ""]);
    expect(project.variant).toBe(30);
    expect(project.menuItems).toHaveLength(8);
    expect(project.menuItems[0].id).toBe("menu-2");
    expect([...project.poster.intro].length).toBe(80);
    expect(project.poster.date).toBe("");
  });

  it("빈 메뉴 목록은 그대로 둔다", () => {
    const project = normalizeProject({ id: "b-empty-menu", menuItems: [] })!;
    expect(project.menuItems).toEqual([]);
  });

  it("normalizeProjects: 잘못된 항목 제외, ID 중복 제거, 최대 10개", () => {
    const valid = Array.from({ length: 12 }, (_, i) => ({
      id: `b${i}`,
      name: `브랜드${i}`,
      createdAt: i,
      updatedAt: i,
    }));
    const result = normalizeProjects([null, { name: "id 없음" }, ...valid, { ...valid[0] }]);
    expect(result.projects).toHaveLength(10);
    expect(result.projects.map((p) => p.id)).toEqual(valid.slice(0, 10).map((p) => p.id));
    expect(result.dropped).toBe(5);
    expect(normalizeProjects("nope")).toEqual({ projects: [], dropped: 0 });
  });
});

describe("normalizeDraft", () => {
  it("값을 정리하고 잘못된 값은 기본값으로 채운다", () => {
    expect(normalizeDraft(null)).toBeNull();
    expect(normalizeDraft({ useCase: "foodCafe", keywords: ["커피", "빵"], tone: "clean", variant: 2 })).toEqual({
      useCase: "foodCafe",
      keywords: ["커피", "빵"],
      tone: "clean",
      variant: 2,
    });
    expect(normalizeDraft({ useCase: "x", keywords: [" 팝콘! ", 5], tone: "x", variant: -3 })).toEqual({
      useCase: "classShop",
      keywords: ["팝콘", ""],
      tone: "cute",
      variant: 0,
    });
    expect(normalizeDraft({ variant: 999 })?.variant).toBe(30);
    expect(createEmptyDraft()).toEqual({ useCase: "classShop", keywords: ["", ""], tone: "cute", variant: 0 });
  });
});

describe("가격 정리", () => {
  it("숫자·콤마·원·문의를 정리한다", () => {
    expect(normalizePrice("5,000")).toBe("5000");
    expect(normalizePrice("5000원")).toBe("5000");
    expect(normalizePrice(" 3000 ")).toBe("3000");
    expect(normalizePrice("문의")).toBe("문의");
    expect(normalizePrice("공짜")).toBeNull();
    expect(normalizePrice("")).toBeNull();
    expect(normalizePrice("000")).toBe("0");
  });

  it("화면에는 천 단위 콤마와 원을 붙인다", () => {
    expect(formatPrice("5000")).toBe("5,000원");
    expect(formatPrice("5,000")).toBe("5,000원");
    expect(formatPrice("문의")).toBe("문의");
    expect(formatPrice("")).toBe("문의");
  });
});

describe("suggestSlogans", () => {
  it("항상 3개, 30자 이하, 중복 없음, 결정적", () => {
    const cases = [
      { name: "구름팝", keywords: ["팝콘", "구름"] as [string, string], tone: "cute" as Tone },
      { name: "가나다라마바사아자차카타", keywords: ["가나다라마바", "사아자차카타"] as [string, string], tone: "traditional" as Tone },
      { name: "별그림 공방", keywords: ["그림", "별"] as [string, string], tone: "clean" as Tone },
      { name: "로봇랜드", keywords: ["로봇", "게임"] as [string, string], tone: "fun" as Tone },
    ];
    for (const input of cases) {
      for (const tone of ["cute", "clean", "fun", "traditional"] as Tone[]) {
        const result = suggestSlogans({ ...input, tone });
        expect(result).toHaveLength(3);
        expect(new Set(result).size).toBe(3);
        for (const slogan of result) {
          expect([...slogan].length).toBeLessThanOrEqual(30);
          expect(slogan.length).toBeGreaterThan(0);
          expect(slogan).not.toContain("{");
        }
        expect(suggestSlogans({ ...input, tone })).toEqual(result);
      }
    }
  });

  it("이름이 들어간 문구를 제안한다", () => {
    const result = suggestSlogans({ name: "구름팝", keywords: ["팝콘", "구름"], tone: "cute" });
    expect(result.some((s) => s.includes("구름팝"))).toBe(true);
  });
});

describe("팔레트 12종과 대비 제안", () => {
  it("모든 프리셋의 대비 문제는 제안 색으로 해결된다", () => {
    for (const palette of PALETTES) {
      for (const issue of paletteWarnings(palette.tokens)) {
        if (issue.low) {
          const fixed = suggestReadableText(palette.tokens.background, issue.token === "text" ? palette.tokens.text : palette.tokens.accent, issue.minRatio);
          expect(contrastRatio(fixed, palette.tokens.background)).toBeGreaterThanOrEqual(issue.minRatio - 1e-9);
        }
      }
    }
  });

  it("기본 메뉴 3개는 이름·가격이 채워져 있다", () => {
    const items = defaultMenuItems();
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.price).toBe("문의");
    }
  });
});
