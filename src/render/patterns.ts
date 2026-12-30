import { normalizeHex } from "../domain/contrast";
import type { PatternId } from "../domain/types";

/** '#rrggbb' + 투명도 → 'rgba(r, g, b, a)' (oklch·color-mix 같은 최신 함수는 쓰지 않는다) */
export function hexToRgba(hex: string, alpha: number): string {
  const normalized = normalizeHex(hex) ?? "#000000";
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export type PatternStyle = {
  backgroundImage?: string;
  backgroundSize?: string;
};

/**
 * 배경 패턴 3종(단색·점·줄무늬). 팔레트 색을 옅게 섞어 CSS 그라디언트로만 만든다.
 * 외부 이미지를 쓰지 않고 html-to-image가 그대로 복제할 수 있는 문법만 쓴다.
 */
export function patternBackground(
  pattern: PatternId,
  colorHex: string,
  options: { scale?: number; strength?: number } = {},
): PatternStyle {
  if (pattern === "solid") return {};
  const scale = options.scale ?? 1;
  const strength = options.strength ?? 1;
  if (pattern === "dots") {
    const size = Math.max(8, Math.round(30 * scale));
    const radius = Math.max(1.5, 3 * scale);
    return {
      backgroundImage: `radial-gradient(circle, ${hexToRgba(colorHex, 0.28 * strength)} ${radius.toFixed(2)}px, transparent ${(radius + 0.8).toFixed(2)}px)`,
      backgroundSize: `${size}px ${size}px`,
    };
  }
  const band = Math.max(4, Math.round(14 * scale));
  const period = Math.max(band + 6, Math.round(40 * scale));
  const color = hexToRgba(colorHex, 0.16 * strength);
  return {
    backgroundImage: `repeating-linear-gradient(135deg, ${color} 0px, ${color} ${band}px, transparent ${band}px, transparent ${period}px)`,
    backgroundSize: "auto",
  };
}
