import { describe, expect, it } from "vitest";
import { PALETTES } from "../../src/data/palettes";
import { contrastRatio, isValidHex, suggestReadableText } from "../../src/domain/contrast";
import {
  ACCENT_MIN_RATIO,
  cleanTokens,
  effectiveTokens,
  firstContrastIssue,
  getPaletteById,
  isPaletteTokens,
  makeCustomPalette,
  paletteWarnings,
  recommendPalettes,
  TEXT_MIN_RATIO,
} from "../../src/domain/palette";
import type { Tone, UseCase } from "../../src/domain/types";

describe("팔레트 데이터 12종", () => {
  it("12종이고 ID·이름이 겹치지 않는다", () => {
    expect(PALETTES).toHaveLength(12);
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(12);
    expect(new Set(PALETTES.map((p) => p.name)).size).toBe(12);
  });

  it("모든 팔레트가 5색 유효한 hex와 느낌 문장을 가진다", () => {
    for (const palette of PALETTES) {
      expect(palette.feel.length).toBeGreaterThan(3);
      for (const hex of Object.values(palette.tokens)) {
        expect(isValidHex(hex)).toBe(true);
      }
      expect(Object.keys(palette.tokens).sort()).toEqual(
        ["accent", "background", "primary", "secondary", "text"].sort(),
      );
    }
  });

  it("설계 이름을 모두 포함한다", () => {
    const names = PALETTES.map((p) => p.name);
    for (const expected of [
      "버터 팝콘",
      "솜사탕 하늘",
      "숲속 공방",
      "달빛 먹색",
      "복숭아 식탁",
      "바다 유리",
      "크림 도서관",
      "들꽃 시장",
      "네이비 스튜디오",
      "한지 다방",
      "레몬 축제",
      "밤하늘 전시",
    ]) {
      expect(names).toContain(expected);
    }
  });
});

describe("paletteWarnings", () => {
  it("12개 프리셋의 경고 여부가 의도한 대로다", () => {
    const lowText = PALETTES.filter((p) => contrastRatio(p.tokens.text, p.tokens.background) < TEXT_MIN_RATIO);
    const lowAccent = PALETTES.filter(
      (p) => contrastRatio(p.tokens.accent, p.tokens.background) < ACCENT_MIN_RATIO,
    );
    // 경고 기능을 경험해 보도록 일부러 낮춘 팔레트
    expect(lowText.map((p) => p.id)).toEqual(["lemon-festival"]);
    expect(lowAccent.map((p) => p.id)).toEqual(["cotton-sky"]);
  });

  it("모든 프리셋에서 text·accent 두 항목을 점검하고, 낮은 항목에만 제안을 준다", () => {
    for (const palette of PALETTES) {
      const issues = paletteWarnings(palette.tokens);
      expect(issues.map((i) => i.token)).toEqual(["text", "accent"]);
      for (const issue of issues) {
        if (issue.low) {
          expect(issue.suggestion).toBeTruthy();
          expect(contrastRatio(issue.suggestion as string, palette.tokens.background)).toBeGreaterThanOrEqual(
            issue.minRatio - 1e-9,
          );
        } else {
          expect(issue.suggestion).toBeUndefined();
        }
      }
    }
  });

  it("레몬 축제는 text 경고, 솜사탕 하늘은 accent 경고가 먼저 나온다", () => {
    const lemon = getPaletteById("lemon-festival");
    const cotton = getPaletteById("cotton-sky");
    expect(lemon && firstContrastIssue(lemon.tokens)?.token).toBe("text");
    expect(cotton && firstContrastIssue(cotton.tokens)?.token).toBe("accent");
    expect(lemon && firstContrastIssue(lemon.tokens)?.suggestion).toBe(
      lemon && suggestReadableText(lemon.tokens.background, lemon.tokens.text, TEXT_MIN_RATIO),
    );
  });

  it("읽기 좋은 프리셋은 경고가 없다", () => {
    const butter = getPaletteById("butter-popcorn");
    expect(butter && paletteWarnings(butter.tokens).every((i) => !i.low)).toBe(true);
  });
});

describe("effectiveTokens / 추천 / 사용자 지정", () => {
  const custom = {
    primary: "#112233",
    secondary: "#445566",
    accent: "#778899",
    background: "#ffffff",
    text: "#111111",
  };

  it("paletteId가 있으면 프리셋을, 없으면 customPalette를 쓴다", () => {
    const preset = PALETTES[0];
    expect(effectiveTokens({ paletteId: preset.id, customPalette: custom })).toEqual(preset.tokens);
    expect(effectiveTokens({ paletteId: null, customPalette: custom })).toEqual(custom);
  });

  it("없는 paletteId면 customPalette를 쓴다", () => {
    expect(effectiveTokens({ paletteId: "nope", customPalette: custom })).toEqual(custom);
  });

  it("makeCustomPalette는 사용자 지정 이름을 준다", () => {
    const p = makeCustomPalette(custom);
    expect(p.id).toBe("custom");
    expect(p.tokens).toEqual(custom);
  });

  it("isPaletteTokens / cleanTokens", () => {
    expect(isPaletteTokens(custom)).toBe(true);
    expect(isPaletteTokens({ ...custom, text: "red" })).toBe(false);
    expect(isPaletteTokens(null)).toBe(false);
    expect(cleanTokens({ ...custom, primary: "#ABC" })).toEqual({ ...custom, primary: "#aabbcc" });
    expect(cleanTokens({ ...custom, primary: "nope" })).toBeNull();
  });

  it("추천 팔레트 3개는 결정적이고 저대비 팔레트를 넣지 않는다", () => {
    const useCases: UseCase[] = ["classShop", "foodCafe", "clubExhibit", "service", "other"];
    const tones: Tone[] = ["cute", "clean", "fun", "traditional"];
    for (const useCase of useCases) {
      for (const tone of tones) {
        const a = recommendPalettes(useCase, tone);
        const b = recommendPalettes(useCase, tone);
        expect(a).toHaveLength(3);
        expect(a.map((p) => p.id)).toEqual(b.map((p) => p.id));
        expect(new Set(a.map((p) => p.id)).size).toBe(3);
        for (const palette of a) {
          expect(
            contrastRatio(palette.tokens.text, palette.tokens.background),
          ).toBeGreaterThanOrEqual(TEXT_MIN_RATIO);
        }
      }
    }
  });

  it("업종·분위기에 맞는 팔레트가 먼저 온다", () => {
    const foodCute = recommendPalettes("foodCafe", "cute").map((p) => p.id);
    expect(foodCute).toContain("butter-popcorn");
    expect(foodCute[0]).toBe("butter-popcorn");
    const hanji = recommendPalettes("foodCafe", "traditional").map((p) => p.id);
    expect(hanji).toContain("hanji-teahouse");
  });
});
