import { PALETTES } from "../data/palettes";
import { contrastRatio, isValidHex, normalizeHex, suggestReadableText } from "./contrast";
import type { Palette, PaletteTokenName, PaletteTokens, Tone, UseCase } from "./types";

/** 본문·가격 등 일반 글자에 요구하는 최소 대비 (WCAG AA) */
export const TEXT_MIN_RATIO = 4.5;
/** 포인트색은 큰 글자·그래픽 강조에 쓰므로 3:1 이상을 요구한다 */
export const ACCENT_MIN_RATIO = 3.0;

export const PALETTE_TOKEN_NAMES: PaletteTokenName[] = [
  "primary",
  "secondary",
  "accent",
  "background",
  "text",
];

export function getPaletteById(id: string | null | undefined): Palette | undefined {
  if (!id) return undefined;
  return PALETTES.find((p) => p.id === id);
}

/** 프로젝트가 실제로 쓰는 5색 토큰 (프리셋 또는 사용자 지정) */
export function effectiveTokens(project: {
  paletteId: string | null;
  customPalette: PaletteTokens;
}): PaletteTokens {
  const preset = getPaletteById(project.paletteId);
  return preset ? { ...preset.tokens } : { ...project.customPalette };
}

export function isPaletteTokens(value: unknown): value is PaletteTokens {
  if (!value || typeof value !== "object") return false;
  const tokens = value as Record<string, unknown>;
  return PALETTE_TOKEN_NAMES.every(
    (name) => typeof tokens[name] === "string" && isValidHex(tokens[name] as string),
  );
}

/** 5색 토큰을 소문자 #rrggbb 로 정리. 잘못된 값이면 null */
export function cleanTokens(tokens: PaletteTokens): PaletteTokens | null {
  const out = {} as PaletteTokens;
  for (const name of PALETTE_TOKEN_NAMES) {
    const hex = isValidHex(tokens[name]) ? normalizeHex(tokens[name]) : null;
    if (!hex) return null;
    out[name] = hex;
  }
  return out;
}

export type PaletteContrastIssue = {
  token: "text" | "accent";
  ratio: number;
  low: boolean;
  minRatio: number;
  suggestion?: string;
};

/** text/background(4.5:1)와 accent/background(3:1) 대비를 점검한다 */
export function paletteWarnings(tokens: PaletteTokens): PaletteContrastIssue[] {
  const textRatio = contrastRatio(tokens.text, tokens.background);
  const textLow = textRatio < TEXT_MIN_RATIO;
  const accentRatio = contrastRatio(tokens.accent, tokens.background);
  const accentLow = accentRatio < ACCENT_MIN_RATIO;
  return [
    {
      token: "text",
      ratio: textRatio,
      low: textLow,
      minRatio: TEXT_MIN_RATIO,
      suggestion: textLow
        ? suggestReadableText(tokens.background, tokens.text, TEXT_MIN_RATIO)
        : undefined,
    },
    {
      token: "accent",
      ratio: accentRatio,
      low: accentLow,
      minRatio: ACCENT_MIN_RATIO,
      suggestion: accentLow
        ? suggestReadableText(tokens.background, tokens.accent, ACCENT_MIN_RATIO)
        : undefined,
    },
  ];
}

/** 대비가 낮은 항목 중 가장 먼저 고칠 것 (text → accent 순) */
export function firstContrastIssue(tokens: PaletteTokens): PaletteContrastIssue | undefined {
  return paletteWarnings(tokens).find((issue) => issue.low);
}

/** 사용자 지정 팔레트를 Palette 모양으로 감싼다 */
export function makeCustomPalette(tokens: PaletteTokens): Palette {
  return {
    id: "custom",
    name: "내가 만든 팔레트",
    feel: "직접 고른 5가지 색",
    tokens: { ...tokens },
    useCases: [],
    tones: [],
  };
}

/**
 * 업종·분위기에 맞는 팔레트 3개를 고른다.
 * 점수 = 업종 일치(2) + 분위기 일치(1). 읽기 어려운(대비 미달) 팔레트는 뒤로 미룬다.
 * 같은 입력이면 항상 같은 순서를 돌려준다.
 */
export function recommendPalettes(useCase: UseCase, tone: Tone): Palette[] {
  const scored = PALETTES.map((palette, index) => {
    const lowContrast = contrastRatio(palette.tokens.text, palette.tokens.background) < TEXT_MIN_RATIO;
    const score =
      (palette.useCases.includes(useCase) ? 2 : 0) + (palette.tones.includes(tone) ? 1 : 0);
    return { palette, index, score, lowContrast };
  });
  scored.sort((a, b) => {
    if (a.lowContrast !== b.lowContrast) return a.lowContrast ? 1 : -1;
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });
  return scored.slice(0, 3).map((entry) => entry.palette);
}
