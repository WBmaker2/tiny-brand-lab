import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  formatRatio,
  hexToHsl,
  hslToHex,
  isValidHex,
  normalizeHex,
  pickReadableColor,
  relativeLuminance,
  suggestReadableText,
} from "../../src/domain/contrast";
import { PALETTES } from "../../src/data/palettes";

describe("normalizeHex / isValidHex", () => {
  it("3자리와 6자리 hex를 소문자 #rrggbb로 맞춘다", () => {
    expect(normalizeHex("#FFF")).toBe("#ffffff");
    expect(normalizeHex(" #AbC123 ")).toBe("#abc123");
  });

  it("잘못된 값은 null", () => {
    expect(normalizeHex("#12")).toBeNull();
    expect(normalizeHex("ffffff")).toBeNull();
    expect(normalizeHex("#gggggg")).toBeNull();
    expect(isValidHex("#12345g")).toBe(false);
    expect(isValidHex("#123456")).toBe(true);
  });
});

describe("contrastRatio", () => {
  it("검정과 흰색은 21.00", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 2);
  });

  it("같은 색은 1.00", () => {
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });

  it("#767676과 흰색은 4.54", () => {
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("순서를 바꿔도 같다", () => {
    expect(contrastRatio("#ffffff", "#1F2233")).toBeCloseTo(contrastRatio("#1F2233", "#ffffff"), 10);
  });

  it("잘못된 hex는 오류를 던진다", () => {
    expect(() => contrastRatio("#12", "#ffffff")).toThrow();
    expect(() => relativeLuminance("red")).toThrow();
  });

  it("formatRatio는 소수 둘째 자리로 보여 준다", () => {
    expect(formatRatio(5.4)).toBe("5.40:1");
    expect(formatRatio(2.8)).toBe("2.80:1");
  });
});

describe("hexToHsl / hslToHex", () => {
  it("왕복 변환이 비슷하다", () => {
    for (const hex of ["#f4a261", "#2a7f74", "#1f2233", "#ffffff", "#000000"]) {
      const [h, s, l] = hexToHsl(hex);
      const back = hslToHex(h, s, l);
      expect(contrastRatio(back, hex)).toBeLessThan(1.1);
    }
  });
});

describe("suggestReadableText", () => {
  it("이미 기준을 넘으면 그대로 둔다", () => {
    expect(suggestReadableText("#ffffff", "#222222")).toBe("#222222");
    expect(suggestReadableText("#ffffff", "#222222", 4.5)).toBe("#222222");
  });

  it("밝은 배경에서는 글자를 어둡게 만든다", () => {
    const bg = "#FFFBE0";
    const current = "#F2D64B";
    const fixed = suggestReadableText(bg, current);
    expect(contrastRatio(fixed, bg)).toBeGreaterThanOrEqual(4.5);
    expect(relativeLuminance(fixed)).toBeLessThan(relativeLuminance(current));
    expect(contrastRatio(current, bg)).toBeLessThan(4.5);
  });

  it("어두운 배경에서는 글자를 밝게 만든다", () => {
    const bg = "#1F2233";
    const current = "#3A3F66";
    const fixed = suggestReadableText(bg, current);
    expect(contrastRatio(fixed, bg)).toBeGreaterThanOrEqual(4.5);
    expect(relativeLuminance(fixed)).toBeGreaterThan(relativeLuminance(current));
  });

  it("어떤 배경에서도 결과 대비가 기준 이상이다", () => {
    const colors = [
      "#000000",
      "#ffffff",
      "#808080",
      "#777777",
      "#FFFBE0",
      "#1F2233",
      "#F48FB1",
      "#00ff00",
      ...PALETTES.flatMap((p) => Object.values(p.tokens)),
    ];
    for (const bg of colors) {
      for (const fg of colors) {
        const fixed = suggestReadableText(bg, fg, 4.5);
        expect(contrastRatio(fixed, bg)).toBeGreaterThanOrEqual(4.5 - 1e-9);
        const accentFixed = suggestReadableText(bg, fg, 3);
        expect(contrastRatio(accentFixed, bg)).toBeGreaterThanOrEqual(3 - 1e-9);
      }
    }
  });

  it("잘못된 배경 hex는 오류", () => {
    expect(() => suggestReadableText("not-a-color", "#000000")).toThrow();
  });
});

describe("pickReadableColor", () => {
  it("선호 색이 기준을 넘으면 그대로 쓴다", () => {
    expect(pickReadableColor("#2F6B4F", ["#ffffff", "#000000"], "#ffffff", 3)).toBe("#ffffff");
  });

  it("선호 색이 낮으면 후보 중 대비가 가장 큰 색을 고른다", () => {
    const picked = pickReadableColor("#F7B7D2", ["#F48FB1", "#4A3B5C", "#FFFFFF"], "#F48FB1", 3);
    expect(picked).toBe("#4a3b5c");
  });
});
