import { describe, expect, it } from "vitest";
import { createProjectFromDraft } from "../../src/domain/brand";
import {
  BACKUP_JSON_FORMAT,
  parseBackupJson,
  parseProjectJson,
  PROJECT_JSON_MAX_BYTES,
  serializeBackupJson,
  serializeProjectJson,
  validateImportedProject,
} from "../../src/export/project-json";

function sampleProject() {
  return createProjectFromDraft(
    { useCase: "foodCafe", keywords: ["커피", "빵"], tone: "clean", variant: 2 },
    "커피빵",
    "custom",
    { now: 1000, id: "b-origin" },
  );
}

function wrap(project: unknown, overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: "tiny-brand-lab",
    version: 1,
    exportedAt: "2026-12-31T00:00:00.000Z",
    project,
    ...overrides,
  });
}

describe("프로젝트 JSON 내보내기·가져오기", () => {
  it("직렬화한 JSON을 다시 가져오면 같은 내용의 새 프로젝트가 된다", () => {
    const project = sampleProject();
    const text = serializeProjectJson(project, new Date("2026-12-31T03:00:00Z"));
    const parsedJson = JSON.parse(text);
    expect(parsedJson.format).toBe("tiny-brand-lab");
    expect(parsedJson.version).toBe(1);
    expect(parsedJson.exportedAt).toBe("2026-12-31T03:00:00.000Z");
    expect(parsedJson.project.id).toBe("b-origin");

    const result = parseProjectJson(text, 5000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.project.id).not.toBe(project.id);
    expect(result.project.createdAt).toBe(5000);
    expect(result.project.updatedAt).toBe(5000);
    expect(result.project.name).toBe(project.name);
    expect(result.project.keywords).toEqual(project.keywords);
    expect(result.project.paletteId).toBe(project.paletteId);
    expect(result.project.customPalette).toEqual(project.customPalette);
    expect(result.project.menuItems).toEqual(project.menuItems);
    expect(result.project.fontPair).toBe(project.fontPair);
    expect(result.project.symbol).toEqual(project.symbol);
    expect(result.project.backgroundPattern).toBe(project.backgroundPattern);
  });

  it("내용을 바꾼 프로젝트도 그대로 오간다", () => {
    const project = sampleProject();
    const edited = {
      ...project,
      name: "별그림 공방",
      slogan: "한입, 구름처럼 가벼운 팝콘",
      paletteId: null,
      customPalette: {
        primary: "#112233",
        secondary: "#445566",
        accent: "#778899",
        background: "#ffffff",
        text: "#111111",
      },
      backgroundPattern: "stripes" as const,
      signAlign: "center" as const,
      logoTransparent: true,
      logoPngSize: "2048" as const,
      menuLayout: "cards" as const,
      posterLayout: "split" as const,
      menuNote: "가격은 바뀔 수 있어요.",
      poster: { eventTitle: "겨울 전시", intro: "소개", date: "12월 30일", time: "오전", place: "2층" },
    };
    const result = parseProjectJson(wrap(edited), 7000);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.project).toMatchObject({
        name: "별그림 공방",
        slogan: "한입, 구름처럼 가벼운 팝콘",
        paletteId: null,
        backgroundPattern: "stripes",
        signAlign: "center",
        logoTransparent: true,
        logoPngSize: "2048",
        menuLayout: "cards",
        posterLayout: "split",
        menuNote: "가격은 바뀔 수 있어요.",
        poster: edited.poster,
      });
    }
  });

  it("JSON이 아니거나 빈 파일이면 이유를 알려 준다", () => {
    expect(parseProjectJson("")).toMatchObject({ ok: false });
    expect(parseProjectJson("   ")).toMatchObject({ ok: false });
    const broken = parseProjectJson("{not json");
    expect(broken.ok).toBe(false);
    if (!broken.ok) expect(broken.reason).toContain("JSON");
    expect(parseProjectJson("[]")).toMatchObject({ ok: false });
  });

  it("형식·버전·project가 다르면 거부한다", () => {
    const project = sampleProject();
    const wrongFormat = parseProjectJson(wrap(project, { format: "other-app" }));
    expect(wrongFormat.ok).toBe(false);
    if (!wrongFormat.ok) expect(wrongFormat.reason).toContain("format");

    const wrongVersion = parseProjectJson(wrap(project, { version: 2 }));
    expect(wrongVersion.ok).toBe(false);
    if (!wrongVersion.ok) expect(wrongVersion.reason).toContain("버전");

    const noProject = parseProjectJson(JSON.stringify({ format: "tiny-brand-lab", version: 1 }));
    expect(noProject.ok).toBe(false);
  });

  it("1MB를 넘으면 거부한다", () => {
    const big = "a".repeat(PROJECT_JSON_MAX_BYTES + 10);
    const result = parseProjectJson(big);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("1MB");
  });

  it("스키마·길이·색·아이디·개수를 검사한다", () => {
    const project = sampleProject();
    expect(validateImportedProject(project)).toBeNull();

    const cases: Array<[string, unknown, RegExp]> = [
      ["이름 1자", { ...project, name: "가" }, /이름/],
      ["이름 차단어", { ...project, name: "스타벅스" }, /이름/],
      ["슬로건 31자", { ...project, slogan: "가".repeat(31) }, /슬로건/],
      ["글자색 hex 오류", { ...project, customPalette: { ...project.customPalette, text: "red" } }, /hex/],
      ["팔레트 없음", { ...project, paletteId: "nope" }, /팔레트/],
      ["폰트 ID 오류", { ...project, fontPair: "nope" }, /폰트/],
      ["분위기 오류", { ...project, tone: "nope" }, /분위기/],
      ["배치 오류", { ...project, layout: "diagonal" }, /배치/],
      ["템플릿 오류", { ...project, activeTemplate: "billboard" }, /템플릿/],
      ["심볼 ID 오류", { ...project, symbol: { ...project.symbol, id: "dragon" } }, /심볼/],
      ["메뉴 9개", { ...project, menuItems: Array.from({ length: 9 }, (_, i) => ({ id: `m${i}`, name: "메뉴", price: "1000", description: "", badge: "" })) }, /8개/],
      ["메뉴 이름 21자", { ...project, menuItems: [{ id: "m1", name: "가".repeat(21), price: "1000", description: "", badge: "" }] }, /메뉴 이름/],
      ["메뉴 설명 31자", { ...project, menuItems: [{ id: "m1", name: "메뉴", price: "1000", description: "가".repeat(31), badge: "" }] }, /메뉴 설명/],
      ["메뉴 배지 오류", { ...project, menuItems: [{ id: "m1", name: "메뉴", price: "1000", description: "", badge: "최고" }] }, /배지/],
      ["포스터 제목 31자", { ...project, poster: { ...project.poster, eventTitle: "가".repeat(31) } }, /행사 제목/],
      ["포스터 소개 81자", { ...project, poster: { ...project.poster, intro: "가".repeat(81) } }, /한 줄 소개/],
      ["포스터 날짜 31자", { ...project, poster: { ...project.poster, date: "가".repeat(31) } }, /date|날짜|길어요/],
      ["키워드 7자", { ...project, keywords: ["가나다라마바사", "구름"] }, /키워드/],
      ["키워드 1개", { ...project, keywords: ["팝콘"] }, /키워드/],
      ["시각 없음", { ...project, createdAt: undefined }, /시각/],
      ["project가 배열", [], /객체/],
    ];
    for (const [label, value, pattern] of cases) {
      const reason = validateImportedProject(value);
      expect(reason, label).not.toBeNull();
      expect(reason ?? "", label).toMatch(pattern);
      const parsed = parseProjectJson(wrap(value));
      expect(parsed.ok, label).toBe(false);
    }
  });

  it("잘못된 project가 든 JSON은 가져오지 않는다", () => {
    const project = sampleProject();
    const text = wrap({ ...project, name: "가" });
    const result = parseProjectJson(text);
    expect(result.ok).toBe(false);
  });
});

describe("전체 백업 JSON", () => {
  const p1 = createProjectFromDraft(
    { useCase: "classShop", keywords: ["팝콘", "구름"], tone: "cute", variant: 0 },
    "구름팝",
    "generated",
    { now: 1000, id: "b-1" },
  );
  const p2 = createProjectFromDraft(
    { useCase: "foodCafe", keywords: ["커피", "빵"], tone: "clean", variant: 0 },
    "커피빵",
    "custom",
    { now: 2000, id: "b-2" },
  );

  it("프로젝트 여러 개를 한 파일로 내보내고 다시 가져온다", () => {
    const text = serializeBackupJson([p1, p2], new Date("2026-12-31T00:00:00Z"));
    const data = JSON.parse(text);
    expect(data.format).toBe(BACKUP_JSON_FORMAT);
    expect(data.version).toBe(1);
    expect(data.exportedAt).toBe("2026-12-31T00:00:00.000Z");
    expect(data.projects).toHaveLength(2);

    const result = parseBackupJson(text, 9000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.projects).toHaveLength(2);
    expect(result.projects[0].name).toBe("구름팝");
    expect(result.projects[1].name).toBe("커피빵");
    expect(result.projects[0].id).not.toBe("b-1");
    expect(result.projects[1].id).not.toBe("b-2");
    expect(result.projects[0].id).not.toBe(result.projects[1].id);
    expect(result.projects[0].createdAt).toBe(9000);
    expect(result.projects[1].createdAt).toBe(9001);
    expect(result.projects[0].slogan).toBe(p1.slogan);
    expect(result.projects[1].paletteId).toBe(p2.paletteId);
  });

  it("형식·버전·개수·손상·용량 오류를 안내한다", () => {
    expect(parseBackupJson("")).toMatchObject({ ok: false });
    expect(parseBackupJson("{broken")).toMatchObject({ ok: false });
    const projectText = serializeProjectJson(p1);
    const notBackup = parseBackupJson(projectText);
    expect(notBackup.ok).toBe(false);
    if (!notBackup.ok) expect(notBackup.reason).toContain("백업");

    const wrongVersion = parseBackupJson(
      JSON.stringify({ format: BACKUP_JSON_FORMAT, version: 2, projects: [p1] }),
    );
    expect(wrongVersion.ok).toBe(false);
    if (!wrongVersion.ok) expect(wrongVersion.reason).toContain("버전");

    const empty = parseBackupJson(JSON.stringify({ format: BACKUP_JSON_FORMAT, version: 1, projects: [] }));
    expect(empty.ok).toBe(false);

    const tooMany = parseBackupJson(
      JSON.stringify({
        format: BACKUP_JSON_FORMAT,
        version: 1,
        projects: Array.from({ length: 11 }, () => p1),
      }),
    );
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) expect(tooMany.reason).toContain("10개");

    const brokenProject = parseBackupJson(
      JSON.stringify({ format: BACKUP_JSON_FORMAT, version: 1, projects: [p1, { ...p2, name: "가" }] }),
    );
    expect(brokenProject.ok).toBe(false);
    if (!brokenProject.ok) expect(brokenProject.reason).toContain("2번 브랜드");

    const huge = parseBackupJson("a".repeat(PROJECT_JSON_MAX_BYTES + 10));
    expect(huge.ok).toBe(false);
    if (!huge.ok) expect(huge.reason).toContain("1MB");
  });
});
