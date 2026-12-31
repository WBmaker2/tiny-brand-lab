import { isFontPairId } from "../data/fonts";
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
  CARD_LINE_MAX,
  MENU_CATEGORY_MAX,
  MENU_DESC_MAX,
  MENU_NAME_MAX,
  MENU_NOTE_MAX,
  normalizeWhitespace,
  POSTER_FIELD_MAX,
  POSTER_INTRO_MAX,
  POSTER_LINK_MAX,
  POSTER_SCHEDULE_MAX,
  POSTER_TITLE_MAX,
  SLOGAN_MAX,
  STORY_MAX,
} from "../domain/text";
import { SYMBOL_IDS } from "../data/icons";
import type { BrandProject } from "../domain/types";
import { L } from "../i18n/lang";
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
  if (!isRecord(raw)) {
    return L("브랜드 정보(project)가 객체가 아니에요.", "Brand data (project) must be an object.");
  }
  if (!isStr(raw.id, 120, true)) return L("브랜드 ID가 없어요.", "Brand ID is missing.");
  const nameCheck = validateCustomName(typeof raw.name === "string" ? raw.name : "");
  if (!nameCheck.ok) {
    return L(`브랜드 이름이 올바르지 않아요. ${nameCheck.reason}`, `Brand name is not valid. ${nameCheck.reason}`);
  }
  if (!isStr(raw.slogan, SLOGAN_MAX)) {
    return L(`슬로건은 ${SLOGAN_MAX}자까지 쓸 수 있어요.`, `Slogan can be up to ${SLOGAN_MAX} characters.`);
  }
  if (!isStr(raw.menuNote, MENU_NOTE_MAX)) {
    return L(
      `하단 안내문은 ${MENU_NOTE_MAX}자까지 쓸 수 있어요.`,
      `Footer note can be up to ${MENU_NOTE_MAX} characters.`,
    );
  }
  if (!TONES.includes(raw.tone as never)) {
    return L("분위기(tone) 값이 올바르지 않아요.", "Mood (tone) value is not valid.");
  }
  if (!USE_CASES.includes(raw.useCase as never)) {
    return L("업종/용도(useCase) 값이 올바르지 않아요.", "Industry/use (useCase) value is not valid.");
  }
  if (!isFontPairId(raw.fontPair)) return L("폰트(fontPair) 값이 올바르지 않아요.", "Font (fontPair) value is not valid.");
  if (raw.variant !== undefined && (!Number.isInteger(raw.variant) || (raw.variant as number) < 0 || (raw.variant as number) > 30)) {
    return L("변형(variant) 값이 올바르지 않아요.", "Variant value is not valid.");
  }
  if (!Array.isArray(raw.keywords) || raw.keywords.length !== 2 || raw.keywords.some((k) => typeof k !== "string" || charLength(k) > 6)) {
    return L(
      "키워드(keywords)는 6자 이하 문자열 2개여야 해요.",
      "Keywords must be 2 strings of up to 6 characters each.",
    );
  }
  if (!LAYOUTS.includes(raw.layout as never)) {
    return L("워드마크 배치(layout) 값이 올바르지 않아요.", "Wordmark layout value is not valid.");
  }
  if (!PATTERNS.includes(raw.backgroundPattern as never)) {
    return L("배경 패턴 값이 올바르지 않아요.", "Background pattern value is not valid.");
  }
  if (!TEMPLATE_IDS.includes(raw.activeTemplate as never)) {
    return L("템플릿(activeTemplate) 값이 올바르지 않아요.", "Template (activeTemplate) value is not valid.");
  }
  if (raw.paletteId !== null && raw.paletteId !== undefined && !getPaletteById(raw.paletteId as string)) {
    return L("팔레트(paletteId) 값이 올바르지 않아요.", "Palette (paletteId) value is not valid.");
  }
  if (!isPaletteTokens(raw.customPalette)) {
    return L(
      "사용자 팔레트(customPalette)의 5색이 올바른 hex 색이 아니에요.",
      "The 5 colors in the custom palette (customPalette) are not valid hex colors.",
    );
  }
  // 3자리 hex도 허용하지만 normalize 후 모두 유효해야 한다

  const symbol = raw.symbol;
  if (!isRecord(symbol)) return L("심볼(symbol) 정보가 없어요.", "Symbol data (symbol) is missing.");
  const validSymbolIds = ["none", ...SYMBOL_IDS];
  if (!validSymbolIds.includes(symbol.id as string)) return L("심볼 ID가 올바르지 않아요.", "Symbol ID is not valid.");
  if (!["sm", "md", "lg"].includes(symbol.size as string)) {
    return L("심볼 크기 값이 올바르지 않아요.", "Symbol size value is not valid.");
  }
  if (!["none", "circle", "rounded", "drop"].includes(symbol.badge as string)) {
    return L("심볼 배지 값이 올바르지 않아요.", "Symbol badge value is not valid.");
  }
  if (!["accent", "background", "text", "primary"].includes(symbol.colorToken as string)) {
    return L("심볼 색 값이 올바르지 않아요.", "Symbol color value is not valid.");
  }

  if (!Array.isArray(raw.menuItems)) return L("메뉴(menuItems) 목록이 없어요.", "Menu list (menuItems) is missing.");
  if (raw.menuItems.length > 8) return L("메뉴는 8개까지 넣을 수 있어요.", "You can add up to 8 menu items.");
  for (const [index, item] of raw.menuItems.entries()) {
    if (!isRecord(item)) {
      return L(`${index + 1}번 메뉴 형식이 올바르지 않아요.`, `Menu item ${index + 1} has an invalid format.`);
    }
    if (!isStr(item.name, MENU_NAME_MAX)) {
      return L(
        `${index + 1}번 메뉴 이름은 ${MENU_NAME_MAX}자까지 쓸 수 있어요.`,
        `Menu item ${index + 1} name can be up to ${MENU_NAME_MAX} characters.`,
      );
    }
    if (!isStr(item.category, MENU_CATEGORY_MAX)) {
      return L(
        `${index + 1}번 메뉴 분류는 ${MENU_CATEGORY_MAX}자까지 쓸 수 있어요.`,
        `Menu item ${index + 1} category can be up to ${MENU_CATEGORY_MAX} characters.`,
      );
    }
    if (!isStr(item.description, MENU_DESC_MAX)) {
      return L(
        `${index + 1}번 메뉴 설명은 ${MENU_DESC_MAX}자까지 쓸 수 있어요.`,
        `Menu item ${index + 1} description can be up to ${MENU_DESC_MAX} characters.`,
      );
    }
    if (typeof item.price !== "string" || charLength(item.price) > 12) {
      return L(
        `${index + 1}번 메뉴 가격 형식이 올바르지 않아요.`,
        `Menu item ${index + 1} price format is not valid.`,
      );
    }
    // 배지 저장값("", "추천", "인기")은 데이터 형식이므로 한국어 그대로 검사한다
    if (!["", "추천", "인기"].includes(item.badge as string)) {
      return L(
        `${index + 1}번 메뉴 배지 값이 올바르지 않아요.`,
        `Menu item ${index + 1} badge value is not valid.`,
      );
    }
  }

  const poster = raw.poster;
  if (!isRecord(poster)) return L("포스터(poster) 정보가 없어요.", "Poster data (poster) is missing.");
  if (!isStr(poster.eventTitle, POSTER_TITLE_MAX)) {
    return L(
      `행사 제목은 ${POSTER_TITLE_MAX}자까지 쓸 수 있어요.`,
      `Event title can be up to ${POSTER_TITLE_MAX} characters.`,
    );
  }
  if (!isStr(poster.intro, POSTER_INTRO_MAX)) {
    return L(`한 줄 소개는 ${POSTER_INTRO_MAX}자까지 쓸 수 있어요.`, `Intro can be up to ${POSTER_INTRO_MAX} characters.`);
  }
  for (const key of ["date", "time", "place"] as const) {
    if (!isStr(poster[key], POSTER_FIELD_MAX)) {
      return L(
        `포스터 ${key} 값이 너무 길어요. (${POSTER_FIELD_MAX}자까지)`,
        `Poster ${key} value is too long. (up to ${POSTER_FIELD_MAX} characters)`,
      );
    }
  }
  if (!isStr(poster.link, POSTER_LINK_MAX)) {
    return L(
      `QR 링크 주소는 ${POSTER_LINK_MAX}자까지 쓸 수 있어요.`,
      `QR link URL can be up to ${POSTER_LINK_MAX} characters.`,
    );
  }
  if (!isStr(poster.schedule, POSTER_SCHEDULE_MAX)) {
    return L(
      `프로그램(시간표)은 ${POSTER_SCHEDULE_MAX}자까지 쓸 수 있어요.`,
      `Program (schedule) can be up to ${POSTER_SCHEDULE_MAX} characters.`,
    );
  }

  const story = raw.story;
  if (!isRecord(story)) return L("브랜드 기획서(story) 정보가 없어요.", "Brand story (story) data is missing.");
  for (const key of ["nameReason", "lookReason", "remember"] as const) {
    if (!isStr(story[key], STORY_MAX)) {
      return L(
        `브랜드 기획서 항목은 ${STORY_MAX}자까지 쓸 수 있어요.`,
        `Brand story fields can be up to ${STORY_MAX} characters.`,
      );
    }
  }
  const cardInfo = raw.cardInfo;
  if (!isRecord(cardInfo)) {
    return L("명함 연락처(cardInfo) 정보가 없어요.", "Business card contact (cardInfo) data is missing.");
  }
  for (const key of ["line1", "line2"] as const) {
    if (!isStr(cardInfo[key], CARD_LINE_MAX)) {
      return L(
        `명함 연락처는 ${CARD_LINE_MAX}자까지 쓸 수 있어요.`,
        `Business card contact lines can be up to ${CARD_LINE_MAX} characters.`,
      );
    }
  }

  if (!["left", "center"].includes(raw.signAlign as string)) {
    return L("간판 정렬 값이 올바르지 않아요.", "Sign alignment value is not valid.");
  }
  if (!["full", "symbolOnly"].includes(raw.logoMode as string)) {
    return L("로고 구성 값이 올바르지 않아요.", "Logo mode value is not valid.");
  }
  if (typeof raw.logoTransparent !== "boolean") {
    return L("로고 투명 배경 값이 올바르지 않아요.", "Logo transparent background value is not valid.");
  }
  if (!["1080", "2048"].includes(raw.logoPngSize as string)) {
    return L("로고 PNG 크기 값이 올바르지 않아요.", "Logo PNG size value is not valid.");
  }
  if (!["classic", "cards", "feature"].includes(raw.menuLayout as string)) {
    return L("메뉴판 배치 값이 올바르지 않아요.", "Menu layout value is not valid.");
  }
  if (!["center", "split"].includes(raw.posterLayout as string)) {
    return L("포스터 배치 값이 올바르지 않아요.", "Poster layout value is not valid.");
  }
  if (typeof raw.contrastAcknowledged !== "boolean") {
    return L("대비 확인 값이 올바르지 않아요.", "Contrast acknowledgment value is not valid.");
  }
  if (typeof raw.createdAt !== "number" || typeof raw.updatedAt !== "number") {
    return L(
      "만든 시각·수정 시각 값이 올바르지 않아요.",
      "Created/updated timestamp values are not valid.",
    );
  }
  for (const token of PALETTE_TOKEN_NAMES) {
    if (!isValidHex((raw.customPalette as Record<string, string>)[token])) {
      return L("팔레트 hex 색이 올바르지 않아요.", "Palette hex color is not valid.");
    }
  }
  return null;
}

/** JSON 글을 검사해 새 브랜드 프로젝트로 바꾼다 (ID·시각은 새로 발급) */
export function parseProjectJson(text: string, now: number = Date.now()): ImportResult {
  if (typeof text !== "string" || text.trim().length === 0) {
    return { ok: false, reason: L("파일 내용이 비어 있어요.", "The file is empty.") };
  }
  if (text.length > MAX_JSON_CHARS || byteLength(text) > PROJECT_JSON_MAX_BYTES) {
    return {
      ok: false,
      reason: L(
        "파일이 너무 커요. 1MB 이하의 브랜드 JSON만 가져올 수 있어요.",
        "The file is too large. You can only import brand JSON files up to 1 MB.",
      ),
    };
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return {
      ok: false,
      reason: L(
        "JSON 파일을 읽지 못했어요. 파일이 손상되었는지 확인해 주세요.",
        "Could not read the JSON file. Please check that the file is not corrupted.",
      ),
    };
  }
  if (!isRecord(data)) {
    return { ok: false, reason: L("브랜드 간판 연구소의 JSON 파일 형식이 아니에요.", "This is not a Tiny Brand Lab JSON file.") };
  }
  if (data.format !== PROJECT_JSON_FORMAT) {
    return {
      ok: false,
      reason: L(
        "브랜드 간판 연구소에서 내보낸 JSON 파일이 아니에요. (format 값이 달라요)",
        "This JSON file was not exported from Tiny Brand Lab. (format value does not match)",
      ),
    };
  }
  if (data.version !== PROJECT_JSON_VERSION) {
    return {
      ok: false,
      reason: L(
        "지원하지 않는 JSON 버전이에요. (version 1만 가져올 수 있어요)",
        "Unsupported JSON version. (only version 1 can be imported)",
      ),
    };
  }
  const reason = validateImportedProject(data.project);
  if (reason) return { ok: false, reason };

  const normalized = normalizeProject(data.project);
  if (!normalized) return { ok: false, reason: L("브랜드 정보를 읽지 못했어요.", "Could not read the brand data.") };
  const project: BrandProject = {
    ...normalized,
    id: newId("b"),
    createdAt: now,
    updatedAt: now,
    stage: "kit",
  };
  return { ok: true, project, warnings: [] };
}

// ── 전체 백업 JSON (브랜드 최대 10개를 한 파일로) ─────────────

export const BACKUP_JSON_FORMAT = "tiny-brand-lab-backup";
export const BACKUP_JSON_VERSION = 1;
export const BACKUP_MAX_PROJECTS = 10;

export type BackupJsonFile = {
  format: typeof BACKUP_JSON_FORMAT;
  version: typeof BACKUP_JSON_VERSION;
  exportedAt: string;
  projects: BrandProject[];
};

export function serializeBackupJson(projects: BrandProject[], now: Date = new Date()): string {
  const payload: BackupJsonFile = {
    format: BACKUP_JSON_FORMAT,
    version: BACKUP_JSON_VERSION,
    exportedAt: now.toISOString(),
    projects: projects.slice(0, BACKUP_MAX_PROJECTS),
  };
  return JSON.stringify(payload, null, 2);
}

export function exportBackupJson(
  projects: BrandProject[],
  now: Date = new Date(),
): { filename: string; bytes: number; count: number } {
  const text = serializeBackupJson(projects, now);
  const blob = new Blob([text], { type: "application/json" });
  const filename = `tiny-brand-lab_backup_${dateStamp(now)}.json`;
  downloadBlob(blob, filename);
  return { filename, bytes: blob.size, count: Math.min(projects.length, BACKUP_MAX_PROJECTS) };
}

export type BackupImportResult =
  | { ok: true; projects: BrandProject[] }
  | { ok: false; reason: string };

/** 전체 백업 JSON을 검사해 새 ID·시각을 발급한 프로젝트 목록으로 바꾼다 */
export function parseBackupJson(text: string, now: number = Date.now()): BackupImportResult {
  if (typeof text !== "string" || text.trim().length === 0) {
    return { ok: false, reason: L("파일 내용이 비어 있어요.", "The file is empty.") };
  }
  if (text.length > MAX_JSON_CHARS || byteLength(text) > PROJECT_JSON_MAX_BYTES) {
    return {
      ok: false,
      reason: L(
        "파일이 너무 커요. 1MB 이하의 백업 JSON만 가져올 수 있어요.",
        "The file is too large. You can only import backup JSON files up to 1 MB.",
      ),
    };
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return {
      ok: false,
      reason: L(
        "JSON 파일을 읽지 못했어요. 파일이 손상되었는지 확인해 주세요.",
        "Could not read the JSON file. Please check that the file is not corrupted.",
      ),
    };
  }
  if (!isRecord(data)) {
    return {
      ok: false,
      reason: L("브랜드 간판 연구소의 백업 JSON 형식이 아니에요.", "This is not a Tiny Brand Lab backup JSON file."),
    };
  }
  if (data.format !== BACKUP_JSON_FORMAT) {
    return {
      ok: false,
      reason: L(
        "전체 백업 파일이 아니에요. (format 값이 달라요)",
        "This is not a full backup file. (format value does not match)",
      ),
    };
  }
  if (data.version !== BACKUP_JSON_VERSION) {
    return {
      ok: false,
      reason: L(
        "지원하지 않는 백업 버전이에요. (version 1만 가져올 수 있어요)",
        "Unsupported backup version. (only version 1 can be imported)",
      ),
    };
  }
  if (!Array.isArray(data.projects)) {
    return {
      ok: false,
      reason: L("백업 파일에 브랜드 목록(projects)이 없어요.", "The backup file has no brand list (projects)."),
    };
  }
  if (data.projects.length === 0) {
    return { ok: false, reason: L("백업 파일에 브랜드가 하나도 없어요.", "The backup file contains no brands.") };
  }
  if (data.projects.length > BACKUP_MAX_PROJECTS) {
    return {
      ok: false,
      reason: L(
        `백업에는 브랜드가 ${BACKUP_MAX_PROJECTS}개까지 들어갈 수 있어요.`,
        `A backup can contain up to ${BACKUP_MAX_PROJECTS} brands.`,
      ),
    };
  }
  const projects: BrandProject[] = [];
  for (const [index, raw] of data.projects.entries()) {
    const reason = validateImportedProject(raw);
    if (reason) {
      return {
        ok: false,
        reason: L(`${index + 1}번 브랜드를 가져올 수 없어요. ${reason}`, `Could not import brand ${index + 1}. ${reason}`),
      };
    }
    const normalized = normalizeProject(raw);
    if (!normalized) {
      return { ok: false, reason: L(`${index + 1}번 브랜드를 읽지 못했어요.`, `Could not read brand ${index + 1}.`) };
    }
    projects.push({
      ...normalized,
      id: newId("b"),
      createdAt: now + index,
      updatedAt: now + index,
      stage: "kit",
    });
  }
  return { ok: true, projects };
}
