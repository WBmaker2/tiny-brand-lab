/** 문자열 길이·조사·정규화 도우미 (DOM 없이 동작하는 순수 함수) */

/** 코드 포인트 기준 글자 수 */
export function charLength(text: string): number {
  return [...text].length;
}

/** 코드 포인트 기준으로 앞에서 n글자만 남긴다 */
export function sliceChars(text: string, max: number): string {
  const chars = [...text];
  return chars.length <= max ? text : chars.slice(0, max).join("");
}

/** 제어문자를 지우고 앞뒤 공백 제거, 연속 공백을 1칸으로 */
export function normalizeWhitespace(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const NAME_MAX = 12;
export const SLOGAN_MAX = 30;
export const MENU_NAME_MAX = 20;
export const MENU_DESC_MAX = 30;
export const MENU_CATEGORY_MAX = 10;
export const POSTER_TITLE_MAX = 30;
export const POSTER_INTRO_MAX = 80;
export const POSTER_FIELD_MAX = 30;
export const POSTER_LINK_MAX = 300;
export const POSTER_SCHEDULE_MAX = 200;
export const SCHEDULE_MAX_LINES = 6;
export const STORY_MAX = 80;
export const CARD_LINE_MAX = 30;
export const NAME_MIN = 2;

/** 이름 입력 정규화: NFC, 제어문자 제거, 앞뒤 공백 제거, 연속 공백 1칸 */
export function normalizeNameInput(raw: string): string {
  return normalizeWhitespace(raw);
}

/** 키워드 정규화: 공백 제거, 허용 문자(한글·영문·숫자)만 남기고 6자 제한 */
export function normalizeKeyword(raw: string): string {
  return [...normalizeWhitespace(raw).replace(/\s+/g, "").replace(/[^가-힣a-zA-Z0-9]/g, "")]
    .slice(0, 6)
    .join("");
}

export type KeywordCheck =
  | { ok: true; value: string }
  | { ok: false; reason: string };

export const KEYWORD_MAX = 6;

/** 키워드 직접 입력 검증 (1~6자, 한글·영문·숫자) */
export function validateKeyword(raw: string): KeywordCheck {
  const normalized = normalizeNameInput(raw);
  if (normalized.length === 0) {
    return { ok: false, reason: "키워드를 입력해 주세요." };
  }
  if (/\s/.test(normalized) || /[^가-힣a-zA-Z0-9]/.test(normalized)) {
    return { ok: false, reason: "키워드는 한글, 영문, 숫자만 쓸 수 있어요." };
  }
  if (charLength(normalized) > KEYWORD_MAX) {
    return { ok: false, reason: "키워드는 6자까지 쓸 수 있어요." };
  }
  return { ok: true, value: normalized };
}

export type JosaPair = "을/를" | "이/가" | "은/는" | "과/와" | "으로/로";

function isHangulSyllable(code: number): boolean {
  return code >= 0xac00 && code <= 0xd7a3;
}

/** 마지막 글자에 받침이 있는지 (한글 음절은 유니코드 계산, 숫자·영문은 관례 따름) */
export function hasBatchim(word: string): boolean {
  const chars = [...word.trim()];
  if (chars.length === 0) return false;
  const last = chars[chars.length - 1];
  const code = last.codePointAt(0) ?? 0;
  if (isHangulSyllable(code)) return (code - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(last)) return ["0", "1", "3", "6", "7", "8"].includes(last);
  if (/[a-zA-Z]/.test(last)) {
    const lower = last.toLowerCase();
    // b, c, d, f, g, k, l, m, n, p, q, r, s, t, v, w, x, z 는 받침처럼 읽히는 경우가 많지만
    // 영문 이름은 받침 없음으로 단순화한다.
    return lower === "l" || lower === "m" || lower === "n" || lower === "r";
  }
  return false;
}

/** 알맞은 조사만 돌려준다. 예: josa("구름팝", "을/를") → "을" */
export function josa(word: string, pair: JosaPair): string {
  const [withBat, withoutBat] = pair.split("/");
  const trimmed = word.trim();
  if (!trimmed) return withoutBat;
  const code = [...trimmed][[...trimmed].length - 1].codePointAt(0) ?? 0;
  if (pair === "으로/로") {
    const isRieul = isHangulSyllable(code) && (code - 0xac00) % 28 === 8;
    return hasBatchim(trimmed) && !isRieul ? withBat : withoutBat;
  }
  return hasBatchim(trimmed) ? withBat : withoutBat;
}

/** 알맞은 조사를 붙인다. 예: withJosa("구름팝", "을/를") → "구름팝을" */
export function withJosa(word: string, pair: JosaPair): string {
  return `${word}${josa(word, pair)}`;
}

export const MENU_NOTE_MAX = 60;

/** 오늘 날짜 YYYYMMDD (파일명용) */
export function dateStamp(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

/** 목록을 쉼표로: ["가", "나", "다"] → "가, 나, 다" */
export function joinKoreanList(items: string[]): string {
  return items.join(", ");
}
