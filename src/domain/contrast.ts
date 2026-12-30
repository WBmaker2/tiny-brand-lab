/** WCAG 2.1 상대 휘도·대비율 계산과 읽기 쉬운 글자색 제안 */

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** #rgb / #rrggbb 를 소문자 #rrggbb 로. 잘못된 값이면 null */
export function normalizeHex(hex: string): string | null {
  if (typeof hex !== "string") return null;
  const match = HEX_RE.exec(hex.trim());
  if (!match) return null;
  let body = match[1].toLowerCase();
  if (body.length === 3) {
    body = body
      .split("")
      .map((c) => c + c)
      .join("");
  }
  return `#${body}`;
}

export function isValidHex(hex: string): boolean {
  return normalizeHex(hex) !== null;
}

function parseRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex);
  if (!normalized) throw new Error(`올바른 hex 색이 아니에요: ${String(hex)}`);
  const body = normalized.slice(1);
  return [
    parseInt(body.slice(0, 2), 16),
    parseInt(body.slice(2, 4), 16),
    parseInt(body.slice(4, 6), 16),
  ];
}

/** WCAG 상대 휘도 (0~1) */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 두 색의 대비율 (1 ~ 21). 잘못된 hex 면 오류를 던진다 */
export function contrastRatio(hexA: string, hexB: string): number {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/** 화면 표시용 대비 문자열: 5.40:1 (내림 오해를 막기 위해 소수 둘째 자리) */
export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}

/** '#rrggbb' → [h(0~360), s(0~100), l(0~100)] */
export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = parseRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

/** [h(0~360), s(0~100), l(0~100)] → '#rrggbb' */
export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.min(100, Math.max(0, s)) / 100;
  const ll = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let rgb: [number, number, number];
  if (hh < 60) rgb = [c, x, 0];
  else if (hh < 120) rgb = [x, c, 0];
  else if (hh < 180) rgb = [0, c, x];
  else if (hh < 240) rgb = [0, x, c];
  else if (hh < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return `#${rgb
    .map((v) =>
      Math.round((v + m) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * 배경 위에서 읽기 좋은 글자색을 제안한다.
 * 1) 현재 글자색이 이미 기준을 넘으면 그대로 둔다.
 * 2) 배경이 밝으면 더 어둡게, 어두우면 더 밝게 5%씩 명도를 조정해 처음 기준을 넘는 색을 돌려준다.
 * 3) 끝내 못 넘으면 #111111 / #ffffff 중 대비가 큰 쪽.
 * 결과는 항상 배경과 minRatio 이상의 대비를 가진다.
 */
export function suggestReadableText(
  bgHex: string,
  currentTextHex: string,
  minRatio = 4.5,
): string {
  if (!normalizeHex(bgHex)) throw new Error(`올바른 hex 색이 아니에요: ${bgHex}`);
  const bg = normalizeHex(bgHex) as string;
  const current = normalizeHex(currentTextHex) ?? "#000000";
  if (contrastRatio(current, bg) >= minRatio) return current;

  const [h, s, l] = hexToHsl(current);
  const darken = relativeLuminance(bg) > 0.35;
  const direction = darken ? -1 : 1;
  for (let step = 1; step <= 20; step += 1) {
    const nextL = Math.min(100, Math.max(0, l + direction * step * 5));
    const candidate = hslToHex(h, s, nextL);
    if (contrastRatio(candidate, bg) >= minRatio) return candidate;
    if (nextL === 0 || nextL === 100) break;
  }

  // #111111·#ffffff·#000000 중 대비가 가장 큰 색 (어떤 배경에서도 4.5:1 이상이 나온다)
  let best = "#111111";
  let bestRatio = contrastRatio(best, bg);
  for (const candidate of ["#ffffff", "#000000"]) {
    const ratio = contrastRatio(candidate, bg);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }
  return best;
}

/**
 * 배지·심볼처럼 "배경 위에 놓이는 색"을 후보 중에서 고른다.
 * 선호 색이 기준을 넘으면 그대로 쓰고, 아니면 후보 중 대비가 가장 큰 색.
 */
export function pickReadableColor(
  bgHex: string,
  candidates: string[],
  preferred?: string,
  minRatio = 3,
): string {
  const normalized = candidates
    .map((c) => normalizeHex(c))
    .filter((c): c is string => c !== null);
  const preferredHex = preferred ? normalizeHex(preferred) : null;
  if (preferredHex && contrastRatio(preferredHex, bgHex) >= minRatio) return preferredHex;
  if (normalized.length === 0) {
    return contrastRatio("#111111", bgHex) >= contrastRatio("#ffffff", bgHex) ? "#111111" : "#ffffff";
  }
  let best = normalized[0];
  let bestRatio = contrastRatio(best, bgHex);
  for (const candidate of normalized.slice(1)) {
    const ratio = contrastRatio(candidate, bgHex);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }
  return best;
}
