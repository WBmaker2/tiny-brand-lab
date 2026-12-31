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

// ── 오프라인용 글꼴 미리 받기 ────────────────────────────────
// 편집 화면에서 쓴 글꼴만 캐시되므로, 설정에서 모든 OFL 글꼴을 미리 받아 두어
// 오프라인에서도 다른 글꼴로 바꿀 수 있게 한다.

export const FONT_CACHE_NAME = "tiny-brand-lab-fonts-v1";

export function allFontFamilies(): FontFamilyId[] {
  return Object.keys(FONT_FAMILIES) as FontFamilyId[];
}

export function totalFontBytes(): number {
  return Object.values(FONT_FAMILIES).reduce((sum, family) => sum + family.bytes, 0);
}

export async function isFontCached(family: FontFamilyId): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open(FONT_CACHE_NAME);
    const response = await cache.match(`${baseUrl()}${FONT_FAMILIES[family].file}`, { ignoreVary: true });
    return Boolean(response);
  } catch {
    return false;
  }
}

export async function getOfflineFontStatus(): Promise<{ ready: number; total: number }> {
  const families = allFontFamilies();
  let ready = 0;
  for (const family of families) {
    if (await isFontCached(family)) ready += 1;
  }
  return { ready, total: families.length };
}

/**
 * 모든 OFL 글꼴을 문서와 서비스 워커 캐시에 올린다.
 * 1) document.fonts.load로 글꼴을 실제로 쓰이게 해 CSS 글꼴 요청(no-cors)을 SW가 캐시하게 하고
 * 2) 같은 주소를 no-cors로 한 번 더 요청해 캐시를 확실히 채운다.
 * 서비스 워커가 없으면 Cache Storage에 직접 넣어 본다(가능한 환경에서).
 */
export async function prepareOfflineFonts(
  onProgress?: (done: number, total: number, family: FontFamilyId) => void,
): Promise<{ ok: boolean; ready: number; total: number }> {
  const families = allFontFamilies();
  let done = 0;
  for (const family of families) {
    const url = `${baseUrl()}${FONT_FAMILIES[family].file}`;
    try {
      await loadFontFamily(family);
      try {
        const response = await fetch(url, { mode: "no-cors" });
        if (!(await isFontCached(family)) && typeof caches !== "undefined") {
          try {
            const cache = await caches.open(FONT_CACHE_NAME);
            await cache.put(url, response.clone());
          } catch {
            // opaque 응답을 저장하지 못하는 환경은 넘어간다
          }
        }
      } catch {
        // 네트워크 요청 실패: document.fonts.load가 이미 받았으면 캐시에 있을 수 있다
      }
    } catch {
      // 글꼴 하나 실패는 다음 글꼴로 넘어간다
    }
    done += 1;
    onProgress?.(done, families.length, family);
  }
  const status = await getOfflineFontStatus();
  return { ok: status.ready === status.total, ready: status.ready, total: status.total };
}

/** 테스트용 초기화 */
export function resetFontLoaderForTests(): void {
  loadedFamilies.clear();
  loadingFamilies.clear();
  fontDataUrls.clear();
  loadingDataUrls.clear();
}
