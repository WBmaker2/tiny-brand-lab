import {
  LAYOUTS,
  newId,
  normalizeProject,
  PATTERNS,
  TONES,
  USE_CASES,
} from "../domain/brand";
import { isValidHex } from "../domain/contrast";
import { validateCustomName } from "../domain/naming";
import { isPaletteTokens, PALETTE_TOKEN_NAMES, getPaletteById } from "../domain/palette";
import { TEMPLATE_IDS } from "../domain/templates";
import {
  charLength,
  dateStamp,
  MENU_DESC_MAX,
  MENU_NAME_MAX,
  MENU_NOTE_MAX,
  normalizeWhitespace,
  POSTER_FIELD_MAX,
  POSTER_INTRO_MAX,
  POSTER_TITLE_MAX,
  SLOGAN_MAX,
} from "../domain/text";
import { SYMBOL_IDS } from "../data/icons";
import type { BrandProject } from "../domain/types";
import { downloadBlob } from "./download";

/** Phase 4: 프로젝트 JSON 내보내기·가져오기 (1MB 이하, 스키마 검증) */

export const PROJECT_JSON_FORMAT = "tiny-brand-lab";
export const PROJECT_JSON_VERSION = 1;
export const PROJECT_JSON_MAX_BYTES = 1024 * 1024;

export type ProjectJsonFile = {
  format: typeof PROJECT_JSON_FORMAT;
  version: typeof PROJECT_JSON_VERSION;
  exportedAt: string;
  project: BrandProject;
};

export function serializeProjectJson(project: BrandProject, now: Date = new Date()): string {
  const payload: ProjectJsonFile = {
    format: PROJECT_JSON_FORMAT,
    version: PROJECT_JSON_VERSION,
    exportedAt: now.toISOString(),
    project,
  };
  return JSON.stringify(payload, null, 2);
}

export function exportProjectJson(
  project: BrandProject,
  now: Date = new Date(),
): { filename: string; bytes: number } {
  const text = serializeProjectJson(project, now);
  const blob = new Blob([text], { type: "application/json" });
  const filename = `tiny-brand_project_${dateStamp(now)}.json`;
  downloadBlob(blob, filename);
  return { filename, bytes: blob.size };
}

export type ImportResult =
  | { ok: true; project: BrandProject; warnings: string[] }
  | { ok: false; reason: string };

const MAX_JSON_CHARS = 1024 * 1024;

function byteLength(text: string): number {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(text).length;
  return text.length * 2;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isStr(value: unknown, max: number, required = false): boolean {
  if (value === undefined && !required) return true;
  if (typeof value !== "string") return false;
  const length = charLength(value);
  if (required && normalizeWhitespace(value).length === 0) return false;
  return length <= max;
}

/**
 * 가져온 project 객체를 엄격하게 검사한다.
 * 문자열 길이·색 hex·열거형·아이콘/폰트 ID·메뉴 개수를 확인하고 문제가 있으면 이유를 돌려준다.
 */
export function validateImportedProject(raw: unknown): string | null {
  if (!isRecord(raw)) return "브랜드 정보(project)가 객체가 아니에요.";
  if (!isStr(raw.id, 120, true)) return "브랜드 ID가 없어요.";
  const nameCheck = validateCustomName(typeof raw.name === "string" ? raw.name : "");
  if (!nameCheck.ok) return `브랜드 이름이 올바르지 않아요. ${nameCheck.reason}`;
  if (!isStr(raw.slogan, SLOGAN_MAX)) return `슬로건은 ${SLOGAN_MAX}자까지 쓸 수 있어요.`;
  if (!isStr(raw.menuNote, MENU_NOTE_MAX)) return `하단 안내문은 ${MENU_NOTE_MAX}자까지 쓸 수 있어요.`;
  if (!TONES.includes(raw.tone as never)) return "분위기(tone) 값이 올바르지 않아요.";
  if (!USE_CASES.includes(raw.useCase as never)) return "업종/용도(useCase) 값이 올바르지 않아요.";
  if (!TONES.includes(raw.fontPair as never)) return "폰트(fontPair) 값이 올바르지 않아요.";
  if (raw.variant !== undefined && (!Number.isInteger(raw.variant) || (raw.variant as number) < 0 || (raw.variant as number) > 30)) {
    return "변형(variant) 값이 올바르지 않아요.";
  }
  if (!Array.isArray(raw.keywords) || raw.keywords.length !== 2 || raw.keywords.some((k) => typeof k !== "string" || charLength(k) > 6)) {
    return "키워드(keywords)는 6자 이하 문자열 2개여야 해요.";
  }
  if (!LAYOUTS.includes(raw.layout as never)) return "워드마크 배치(layout) 값이 올바르지 않아요.";
  if (!PATTERNS.includes(raw.backgroundPattern as never)) return "배경 패턴 값이 올바르지 않아요.";
  if (!TEMPLATE_IDS.includes(raw.activeTemplate as never)) return "템플릿(activeTemplate) 값이 올바르지 않아요.";
  if (raw.paletteId !== null && raw.paletteId !== undefined && !getPaletteById(raw.paletteId as string)) {
    return "팔레트(paletteId) 값이 올바르지 않아요.";
  }
  if (!isPaletteTokens(raw.customPalette)) return "사용자 팔레트(customPalette)의 5색이 올바른 hex 색이 아니에요.";
  // 3자리 hex도 허용하지만 normalize 후 모두 유효해야 한다

  const symbol = raw.symbol;
  if (!isRecord(symbol)) return "심볼(symbol) 정보가 없어요.";
  const validSymbolIds = ["none", ...SYMBOL_IDS];
  if (!validSymbolIds.includes(symbol.id as string)) return "심볼 ID가 올바르지 않아요.";
  if (!["sm", "md", "lg"].includes(symbol.size as string)) return "심볼 크기 값이 올바르지 않아요.";
  if (!["none", "circle", "rounded", "drop"].includes(symbol.badge as string)) return "심볼 배지 값이 올바르지 않아요.";
  if (!["accent", "background", "text", "primary"].includes(symbol.colorToken as string)) return "심볼 색 값이 올바르지 않아요.";

  if (!Array.isArray(raw.menuItems)) return "메뉴(menuItems) 목록이 없어요.";
  if (raw.menuItems.length > 8) return "메뉴는 8개까지 넣을 수 있어요.";
  for (const [index, item] of raw.menuItems.entries()) {
    if (!isRecord(item)) return `${index + 1}번 메뉴 형식이 올바르지 않아요.`;
    if (!isStr(item.name, MENU_NAME_MAX)) return `${index + 1}번 메뉴 이름은 ${MENU_NAME_MAX}자까지 쓸 수 있어요.`;
    if (!isStr(item.description, MENU_DESC_MAX)) return `${index + 1}번 메뉴 설명은 ${MENU_DESC_MAX}자까지 쓸 수 있어요.`;
    if (typeof item.price !== "string" || charLength(item.price) > 12) return `${index + 1}번 메뉴 가격 형식이 올바르지 않아요.`;
    if (!["", "추천", "인기"].includes(item.badge as string)) return `${index + 1}번 메뉴 배지 값이 올바르지 않아요.`;
  }

  const poster = raw.poster;
  if (!isRecord(poster)) return "포스터(poster) 정보가 없어요.";
  if (!isStr(poster.eventTitle, POSTER_TITLE_MAX)) return `행사 제목은 ${POSTER_TITLE_MAX}자까지 쓸 수 있어요.`;
  if (!isStr(poster.intro, POSTER_INTRO_MAX)) return `한 줄 소개는 ${POSTER_INTRO_MAX}자까지 쓸 수 있어요.`;
  for (const key of ["date", "time", "place"] as const) {
    if (!isStr(poster[key], POSTER_FIELD_MAX)) return `포스터 ${key} 값이 너무 길어요. (${POSTER_FIELD_MAX}자까지)`;
  }

  if (!["left", "center"].includes(raw.signAlign as string)) return "간판 정렬 값이 올바르지 않아요.";
  if (!["full", "symbolOnly"].includes(raw.logoMode as string)) return "로고 구성 값이 올바르지 않아요.";
  if (typeof raw.logoTransparent !== "boolean") return "로고 투명 배경 값이 올바르지 않아요.";
  if (!["1080", "2048"].includes(raw.logoPngSize as string)) return "로고 PNG 크기 값이 올바르지 않아요.";
  if (!["classic", "cards"].includes(raw.menuLayout as string)) return "메뉴판 배치 값이 올바르지 않아요.";
  if (!["center", "split"].includes(raw.posterLayout as string)) return "포스터 배치 값이 올바르지 않아요.";
  if (typeof raw.contrastAcknowledged !== "boolean") return "대비 확인 값이 올바르지 않아요.";
  if (typeof raw.createdAt !== "number" || typeof raw.updatedAt !== "number") return "만든 시각·수정 시각 값이 올바르지 않아요.";
  for (const token of PALETTE_TOKEN_NAMES) {
    if (!isValidHex((raw.customPalette as Record<string, string>)[token])) return "팔레트 hex 색이 올바르지 않아요.";
  }
  return null;
}

/** JSON 글을 검사해 새 브랜드 프로젝트로 바꾼다 (ID·시각은 새로 발급) */
export function parseProjectJson(text: string, now: number = Date.now()): ImportResult {
  if (typeof text !== "string" || text.trim().length === 0) {
    return { ok: false, reason: "파일 내용이 비어 있어요." };
  }
  if (text.length > MAX_JSON_CHARS || byteLength(text) > PROJECT_JSON_MAX_BYTES) {
    return { ok: false, reason: "파일이 너무 커요. 1MB 이하의 브랜드 JSON만 가져올 수 있어요." };
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "JSON 파일을 읽지 못했어요. 파일이 손상되었는지 확인해 주세요." };
  }
  if (!isRecord(data)) return { ok: false, reason: "브랜드 간판 연구소의 JSON 파일 형식이 아니에요." };
  if (data.format !== PROJECT_JSON_FORMAT) {
    return { ok: false, reason: "브랜드 간판 연구소에서 내보낸 JSON 파일이 아니에요. (format 값이 달라요)" };
  }
  if (data.version !== PROJECT_JSON_VERSION) {
    return { ok: false, reason: "지원하지 않는 JSON 버전이에요. (version 1만 가져올 수 있어요)" };
  }
  const reason = validateImportedProject(data.project);
  if (reason) return { ok: false, reason };

  const normalized = normalizeProject(data.project);
  if (!normalized) return { ok: false, reason: "브랜드 정보를 읽지 못했어요." };
  const project: BrandProject = {
    ...normalized,
    id: newId("b"),
    createdAt: now,
    updatedAt: now,
    stage: "kit",
  };
  return { ok: true, project, warnings: [] };
}
