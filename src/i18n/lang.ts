import type { Language } from "../domain/types";

/**
 * 가벼운 인라인 다국어 도우미 (한국어 · 영어).
 * - L(ko, en): 지금 언어에 맞는 문장을 돌려준다. 반드시 render 함수 안에서 호출한다
 *   (모듈 최상위에서 상수로 만들면 언어를 바꿔도 갱신되지 않는다).
 * - bi / biList: 데이터 개체를 언어에 따라 다르게 읽히도록 getter를 붙인다.
 */

let currentLanguage: Language = "ko";

export function getLanguage(): Language {
  return currentLanguage;
}

export function isEnglish(): boolean {
  return currentLanguage === "en";
}

export function setLanguage(language: Language): void {
  currentLanguage = language === "en" ? "en" : "ko";
  if (typeof document !== "undefined") {
    document.documentElement.lang = currentLanguage === "en" ? "en" : "ko";
  }
}

/** 인라인 번역: 지금 언어가 영어면 en, 아니면 ko */
export function L(ko: string, en: string): string {
  return currentLanguage === "en" ? en : ko;
}

/** 날짜·숫자 포맷용 로케일 */
export function locale(): string {
  return currentLanguage === "en" ? "en-US" : "ko-KR";
}

/** 개체의 일부 속성만 영어로 바꿔 읽히게 한다 (언어를 바꾸면 즉시 반영) */
export function bi<T extends object>(ko: T, en: Partial<T>): T {
  const out = {} as Record<string, unknown>;
  for (const key of Object.keys(ko)) {
    Object.defineProperty(out, key, {
      enumerable: true,
      get: () => {
        if (currentLanguage === "en" && en[key as keyof T] !== undefined) {
          return en[key as keyof T];
        }
        return ko[key as keyof T];
      },
    });
  }
  return out as T;
}

/** 객체 배열을 언어에 따라 다르게 읽히도록 바꾼다 (id 기준으로 영어 속성을 찾는다) */
export function biList<T extends { id: string }>(ko: T[], en: Record<string, Partial<T>>): T[] {
  return ko.map((item) => {
    const override = en[item.id];
    return override ? bi(item, override) : item;
  });
}

/** 문자열로 된 라벨 표를 언어에 따라 다르게 읽히게 한다 */
export function biRecord<T extends Record<string, string>>(ko: T, en: Partial<T>): T {
  return bi(ko, en);
}
