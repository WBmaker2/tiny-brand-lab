import { FONT_FAMILIES, familiesForPair, type FontFamilyId } from "../data/fonts";
import type { FontPairId } from "../domain/types";

/**
 * OFL 폰트 4종을 로컬 woff2로만 불러온다.
 * @font-face는 BASE_URL을 붙여 동적으로 넣는다(하위 경로 배포에서도 폰트 경로가 맞게).
 * 편집 화면에서 고른 페어에 필요한 글꼴만 불러오고, 실패하면 시스템 글꼴로 대신 보여 준다.
 */

const STYLE_ID = "tbl-font-faces";
const SAMPLE_TEXT = "브랜드 간판 연구소 가나다라마바사 ABC xyz 123";
const loadedFamilies = new Set<FontFamilyId>();
const loadingFamilies = new Map<FontFamilyId, Promise<boolean>>();

function baseUrl(): string {
  const base = import.meta.env.BASE_URL || "/";
  return base.endsWith("/") ? base : `${base}/`;
}

function ensureFontFaces(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = Object.values(FONT_FAMILIES)
    .map(
      (family) =>
        `@font-face{font-family:"${family.id}";src:url("${baseUrl()}${family.file}") format("woff2");font-weight:400;font-style:normal;font-display:swap;}`,
    )
    .join("\n");
  document.head.appendChild(style);
}

/** 글꼴 하나를 불러온다. 성공하면 true */
export function loadFontFamily(family: FontFamilyId): Promise<boolean> {
  if (typeof document === "undefined" || !("fonts" in document)) return Promise.resolve(false);
  if (loadedFamilies.has(family)) return Promise.resolve(true);
  const pending = loadingFamilies.get(family);
  if (pending) return pending;
  ensureFontFaces();
  const task = document.fonts
    .load(`400 32px "${family}"`, SAMPLE_TEXT)
    .then(() => {
      const ok = document.fonts.check(`400 32px "${family}"`, SAMPLE_TEXT);
      if (ok) loadedFamilies.add(family);
      return ok;
    })
    .catch(() => false)
    .finally(() => {
      loadingFamilies.delete(family);
    });
  loadingFamilies.set(family, task);
  return task;
}

/** 페어에 필요한 제목·본문 글꼴을 불러온다 */
export async function loadFontPair(pair: FontPairId): Promise<boolean> {
  const results = await Promise.all(familiesForPair(pair).map((family) => loadFontFamily(family)));
  return results.every(Boolean);
}

/** 폰트 로드가 끝난 뒤에 PNG를 만들도록 기다린다 */
export async function waitForFontsReady(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await document.fonts.ready;
  } catch {
    // 폰트 로드 실패는 렌더 실패가 아니다. 시스템 글꼴로 계속 진행한다.
  }
}

export function isFamilyLoaded(family: FontFamilyId): boolean {
  return loadedFamilies.has(family);
}

// ── PNG 저장용 폰트 임베드 CSS ───────────────────────────────
// html-to-image는 문서의 폰트를 fetch로 읽어 data URL로 심는다. 오프라인·CSP 환경에서도
// 확실히 동작하도록 같은 출처(서비스 워커 캐시 포함)에서 직접 읽어 data URL CSS를 만든다.
const fontDataUrls = new Map<FontFamilyId, string>();
const loadingDataUrls = new Map<FontFamilyId, Promise<string | null>>();

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function getFontDataUrl(family: FontFamilyId): Promise<string | null> {
  const cached = fontDataUrls.get(family);
  if (cached) return cached;
  const pending = loadingDataUrls.get(family);
  if (pending) return pending;
  const task = (async (): Promise<string | null> => {
    try {
      const info = FONT_FAMILIES[family];
      const url = `${baseUrl()}${info.file}`;
      let buffer: ArrayBuffer | null = null;
      // 서비스 워커가 캐시한 폰트는 Vary: Origin 때문에 일반 fetch가 오프라인에서 빗나갈 수 있다.
      // Cache Storage를 직접(ignoreVary) 확인해 오프라인에서도 data URL을 만들 수 있게 한다.
      try {
        if (typeof caches !== "undefined") {
          const cached = await caches.match(url, { ignoreVary: true });
          if (cached && cached.ok) buffer = await cached.arrayBuffer();
        }
      } catch {
        buffer = null;
      }
      if (!buffer) {
        const response = await fetch(url);
        if (!response.ok) return null;
        buffer = await response.arrayBuffer();
      }
      const dataUrl = `data:font/woff2;base64,${bufferToBase64(buffer)}`;
      fontDataUrls.set(family, dataUrl);
      return dataUrl;
    } catch {
      return null;
    } finally {
      loadingDataUrls.delete(family);
    }
  })();
  loadingDataUrls.set(family, task);
  return task;
}

/** 페어에 필요한 글꼴을 data URL로 심은 @font-face CSS. 하나도 못 읽으면 undefined */
export async function buildFontEmbedCss(pair: FontPairId): Promise<string | undefined> {
  const parts: string[] = [];
  for (const family of familiesForPair(pair)) {
    const url = await getFontDataUrl(family);
    if (!url) continue;
    parts.push(
      `@font-face{font-family:"${family}";src:url("${url}") format("woff2");font-weight:400;font-style:normal;font-display:block;}`,
    );
  }
  return parts.length > 0 ? parts.join("\n") : undefined;
}

/** 테스트용 초기화 */
export function resetFontLoaderForTests(): void {
  loadedFamilies.clear();
  loadingFamilies.clear();
  fontDataUrls.clear();
  loadingDataUrls.clear();
}
