import { SYMBOL_ICONS } from "../data/icons";
import { MAX_VARIANT } from "./naming";
import {
  cleanTokens,
  effectiveTokens,
  getPaletteById,
  isPaletteTokens,
  PALETTE_TOKEN_NAMES,
  recommendPalettes,
} from "./palette";
import {
  charLength,
  MENU_DESC_MAX,
  MENU_NAME_MAX,
  MENU_NOTE_MAX,
  NAME_MAX,
  normalizeKeyword,
  normalizeWhitespace,
  POSTER_FIELD_MAX,
  POSTER_INTRO_MAX,
  POSTER_TITLE_MAX,
  SLOGAN_MAX,
  sliceChars,
} from "./text";
import type {
  BrandDraft,
  BrandProject,
  LayoutId,
  MenuItem,
  PaletteTokens,
  PatternId,
  PosterFields,
  SymbolBadge,
  SymbolChoice,
  SymbolColorToken,
  SymbolId,
  SymbolSize,
  TemplateId,
  Tone,
  UseCase,
} from "./types";

export const MAX_PROJECTS = 10;

export const TONES: Tone[] = ["cute", "clean", "fun", "traditional"];
export const USE_CASES: UseCase[] = [
  "classShop",
  "foodCafe",
  "clubExhibit",
  "service",
  "other",
];
export const USE_CASE_LABELS: Record<UseCase, string> = {
  classShop: "학급 가게·축제 부스",
  foodCafe: "음식점·카페",
  clubExhibit: "동아리·전시·공방",
  service: "서비스·프로젝트",
  other: "기타",
};
export const LAYOUTS: LayoutId[] = ["horizontal", "stacked", "wordmarkOnly"];
export const LAYOUT_LABELS: Record<LayoutId, string> = {
  horizontal: "가로형 (심볼 + 이름)",
  stacked: "세로형 (심볼 위, 이름 아래)",
  wordmarkOnly: "이름만",
};
export const PATTERNS: PatternId[] = ["solid", "dots", "stripes"];
export const PATTERN_LABELS: Record<PatternId, string> = {
  solid: "단색",
  dots: "점",
  stripes: "줄무늬",
};
export const SYMBOL_SIZES: SymbolSize[] = ["sm", "md", "lg"];
export const SYMBOL_SIZE_LABELS: Record<SymbolSize, string> = {
  sm: "작게",
  md: "보통",
  lg: "크게",
};
export const SYMBOL_BADGES: SymbolBadge[] = ["none", "circle", "rounded", "drop"];
export const SYMBOL_BADGE_LABELS: Record<SymbolBadge, string> = {
  none: "없음",
  circle: "원",
  rounded: "둥근 사각형",
  drop: "물방울",
};
export const SYMBOL_COLOR_TOKENS: SymbolColorToken[] = ["accent", "background", "text", "primary"];
export const SYMBOL_COLOR_LABELS: Record<SymbolColorToken, string> = {
  accent: "포인트색",
  background: "배경색",
  text: "글자색",
  primary: "대표색",
};
export const MENU_BADGES: Array<MenuItem["badge"]> = ["", "추천", "인기"];

const TEMPLATE_VALUES: TemplateId[] = ["sign", "logo", "menu", "poster", "guide"];
const SYMBOL_ID_VALUES: Array<SymbolId | "none"> = ["none", ...SYMBOL_ICONS.map((icon) => icon.id)];

function cleanText(raw: unknown, max: number): string {
  if (typeof raw !== "string") return "";
  return sliceChars(raw.replace(/[\u0000-\u001F\u007F]/g, ""), max);
}

function cleanLine(raw: unknown, max: number): string {
  return sliceChars(normalizeWhitespace(typeof raw === "string" ? raw : ""), max);
}

/** 새 프로젝트 ID 만들기 (결정성 규칙 예외: 저장 식별자) */
export function newId(prefix = "b"): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  const randomPart =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${randomPart}`;
}

export function createEmptyDraft(): BrandDraft {
  return { useCase: "classShop", keywords: ["", ""], tone: "cute", variant: 0 };
}

export function normalizeDraft(raw: unknown): BrandDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const keywordsRaw = Array.isArray(value.keywords) ? value.keywords : ["", ""];
  const keywords: [string, string] = [
    normalizeKeyword(typeof keywordsRaw[0] === "string" ? keywordsRaw[0] : ""),
    normalizeKeyword(typeof keywordsRaw[1] === "string" ? keywordsRaw[1] : ""),
  ];
  const useCase = USE_CASES.includes(value.useCase as UseCase)
    ? (value.useCase as UseCase)
    : "classShop";
  const tone = TONES.includes(value.tone as Tone) ? (value.tone as Tone) : "cute";
  const variantRaw = Number.isFinite(value.variant) ? Math.floor(value.variant as number) : 0;
  return {
    useCase,
    keywords,
    tone,
    variant: Math.min(MAX_VARIANT, Math.max(0, variantRaw)),
  };
}

/** 기본 메뉴 3개 (placeholder). 사용자가 이름·가격을 바꿔 쓴다 */
export function defaultMenuItems(): MenuItem[] {
  return [
    { id: "menu-1", name: "대표 메뉴", price: "문의", description: "", badge: "추천" },
    { id: "menu-2", name: "인기 메뉴", price: "문의", description: "", badge: "인기" },
    { id: "menu-3", name: "새 메뉴", price: "문의", description: "", badge: "" },
  ];
}

export const DEFAULT_MENU_NOTE = "가격은 사정에 따라 달라질 수 있어요.";

export function defaultPoster(): PosterFields {
  return { eventTitle: "", intro: "", date: "", time: "", place: "" };
}

export function defaultSymbol(): SymbolChoice {
  return { id: "none", size: "md", badge: "none", colorToken: "accent" };
}

/** 키워드와 이름이 겹치는 심볼을 기본으로 골라 준다 (없으면 none) */
export function suggestSymbol(keywords: [string, string]): SymbolId | "none" {
  const query = keywords.join(" ").toLowerCase();
  if (!query.trim()) return "none";
  for (const icon of SYMBOL_ICONS) {
    const terms = [icon.name, ...icon.keywords, icon.id];
    if (terms.some((term) => query.includes(term.toLowerCase()) || term.toLowerCase().includes(query.trim()))) {
      return icon.id;
    }
  }
  return "none";
}

export type CreateProjectOptions = { now?: number; id?: string };

/** 초안 + 확정한 이름으로 프로젝트를 만든다 (이름 확정 시 저장) */
export function createProjectFromDraft(
  draft: BrandDraft,
  name: string,
  nameSource: "generated" | "custom",
  options: CreateProjectOptions = {},
): BrandProject {
  const now = options.now ?? Date.now();
  const keywords: [string, string] = [
    normalizeKeyword(draft.keywords[0]),
    normalizeKeyword(draft.keywords[1]),
  ];
  const palette = recommendPalettes(draft.useCase, draft.tone)[0];
  const suggested = suggestSymbol(keywords);
  return {
    id: options.id ?? newId("b"),
    createdAt: now,
    updatedAt: now,
    stage: "kit",
    useCase: draft.useCase,
    keywords,
    tone: draft.tone,
    variant: Math.min(MAX_VARIANT, Math.max(0, draft.variant)),
    name: nameSource === "custom" ? sliceChars(normalizeWhitespace(name), NAME_MAX) : sliceChars(name.trim(), NAME_MAX),
    nameSource,
    slogan: "",
    paletteId: palette.id,
    customPalette: cleanTokens(palette.tokens) as PaletteTokens,
    fontPair: draft.tone,
    symbol: {
      id: suggested,
      size: "md",
      badge: suggested === "none" ? "none" : "circle",
      colorToken: "accent",
    },
    layout: "horizontal",
    backgroundPattern: "solid",
    contrastAcknowledged: false,
    activeTemplate: "sign",
    menuItems: defaultMenuItems(),
    menuNote: DEFAULT_MENU_NOTE,
    poster: defaultPoster(),
    signAlign: "left",
    logoMode: "full",
    logoTransparent: false,
    logoPngSize: "1080",
    menuLayout: "classic",
    posterLayout: "center",
  };
}

/** 프로젝트 복제: 이름 뒤에 " 복사"를 붙이고(12자 제한), 새 ID·시각을 준다 */
export function cloneProject(
  project: BrandProject,
  options: CreateProjectOptions = {},
): BrandProject {
  const now = options.now ?? Date.now();
  const base = sliceChars(project.name.trim(), NAME_MAX - 3);
  const copy: BrandProject = JSON.parse(JSON.stringify(project)) as BrandProject;
  return {
    ...copy,
    id: options.id ?? newId("b"),
    name: `${base} 복사`,
    createdAt: now,
    updatedAt: now,
    stage: "kit",
    menuItems: copy.menuItems.map((item, index) => ({ ...item, id: `menu-${index + 1}` })),
  };
}

/** 가격 입력을 정리한다. 숫자(콤마·공백·'원' 허용)는 숫자만, '문의'는 그대로. 그 외 null */
export function normalizePrice(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed === "문의") return "문의";
  const digits = trimmed.replace(/[,\s]/g, "").replace(/원$/, "");
  if (!/^\d{1,9}$/.test(digits)) return null;
  return digits.replace(/^0+(?=\d)/, "");
}

/** 화면·템플릿에 보여 줄 가격 문자열 */
export function formatPrice(price: string): string {
  const trimmed = price.trim();
  if (trimmed === "문의") return "문의";
  const digits = trimmed.replace(/[,\s]/g, "");
  if (/^\d{1,9}$/.test(digits)) {
    return `${Number(digits).toLocaleString("ko-KR")}원`;
  }
  return trimmed || "문의";
}

function isPriceLike(price: string): boolean {
  const trimmed = price.trim();
  if (trimmed === "문의") return true;
  return /^\d{1,9}$/.test(trimmed.replace(/[,\s]/g, ""));
}

function sanitizeMenuItem(raw: unknown, index: number): MenuItem | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const badge = value.badge === "추천" || value.badge === "인기" ? value.badge : "";
  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : `menu-${index + 1}`,
    name: cleanText(value.name, MENU_NAME_MAX),
    price: cleanText(value.price, 12),
    description: cleanText(value.description, MENU_DESC_MAX),
    badge,
  };
}

function sanitizePoster(raw: unknown): PosterFields {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    eventTitle: cleanText(value.eventTitle, POSTER_TITLE_MAX),
    intro: cleanText(value.intro, POSTER_INTRO_MAX),
    date: cleanText(value.date, POSTER_FIELD_MAX),
    time: cleanText(value.time, POSTER_FIELD_MAX),
    place: cleanText(value.place, POSTER_FIELD_MAX),
  };
}

function sanitizeSymbol(raw: unknown): SymbolChoice {
  const base = defaultSymbol();
  if (!raw || typeof raw !== "object") return base;
  const value = raw as Record<string, unknown>;
  return {
    id: SYMBOL_ID_VALUES.includes(value.id as SymbolId | "none")
      ? (value.id as SymbolId | "none")
      : base.id,
    size: SYMBOL_SIZES.includes(value.size as SymbolSize) ? (value.size as SymbolSize) : base.size,
    badge: SYMBOL_BADGES.includes(value.badge as SymbolBadge)
      ? (value.badge as SymbolBadge)
      : base.badge,
    colorToken: SYMBOL_COLOR_TOKENS.includes(value.colorToken as SymbolColorToken)
      ? (value.colorToken as SymbolColorToken)
      : base.colorToken,
  };
}

/** 저장소·가져오기에서 읽은 값을 안전한 BrandProject로 정리한다. id가 없으면 null */
export function normalizeProject(raw: unknown): BrandProject | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (typeof value.id !== "string" || value.id.trim() === "") return null;
  const now = Date.now();
  const base = createProjectFromDraft(createEmptyDraft(), "이름 없는 브랜드", "custom", {
    now,
    id: value.id,
  });
  const createdAt =
    typeof value.createdAt === "number" && Number.isFinite(value.createdAt)
      ? value.createdAt
      : now;
  const updatedAt =
    typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt)
      ? value.updatedAt
      : createdAt;
  const keywordsRaw = Array.isArray(value.keywords) ? value.keywords : ["", ""];
  const keywords: [string, string] = [
    normalizeKeyword(typeof keywordsRaw[0] === "string" ? keywordsRaw[0] : ""),
    normalizeKeyword(typeof keywordsRaw[1] === "string" ? keywordsRaw[1] : ""),
  ];
  const useCase = USE_CASES.includes(value.useCase as UseCase)
    ? (value.useCase as UseCase)
    : base.useCase;
  const tone = TONES.includes(value.tone as Tone) ? (value.tone as Tone) : base.tone;
  const variantRaw = Number.isFinite(value.variant) ? Math.floor(value.variant as number) : 0;
  const paletteId = getPaletteById(typeof value.paletteId === "string" ? value.paletteId : null);
  const customPalette = isPaletteTokens(value.customPalette)
    ? (cleanTokens(value.customPalette) as PaletteTokens)
    : paletteId
      ? (cleanTokens(paletteId.tokens) as PaletteTokens)
      : base.customPalette;
  const name = cleanLine(value.name, NAME_MAX) || base.name;
  const stage =
    value.stage === "setup" || value.stage === "names" || value.stage === "kit"
      ? value.stage
      : "kit";
  const menuRaw = Array.isArray(value.menuItems) ? value.menuItems : null;
  const menuItems =
    menuRaw === null
      ? defaultMenuItems()
      : menuRaw
          .map((item, index) => sanitizeMenuItem(item, index))
          .filter((item): item is MenuItem => item !== null)
          .slice(0, 8);
  return {
    id: value.id,
    createdAt,
    updatedAt,
    stage,
    useCase,
    keywords,
    tone,
    variant: Math.min(MAX_VARIANT, Math.max(0, variantRaw)),
    name,
    nameSource: value.nameSource === "generated" ? "generated" : "custom",
    slogan: cleanLine(value.slogan, SLOGAN_MAX),
    paletteId: paletteId ? paletteId.id : null,
    customPalette,
    fontPair: TONES.includes(value.fontPair as Tone) ? (value.fontPair as Tone) : tone,
    symbol: sanitizeSymbol(value.symbol),
    layout: LAYOUTS.includes(value.layout as LayoutId) ? (value.layout as LayoutId) : "horizontal",
    backgroundPattern: PATTERNS.includes(value.backgroundPattern as PatternId)
      ? (value.backgroundPattern as PatternId)
      : "solid",
    contrastAcknowledged: value.contrastAcknowledged === true,
    activeTemplate: TEMPLATE_VALUES.includes(value.activeTemplate as TemplateId)
      ? (value.activeTemplate as TemplateId)
      : "sign",
    menuItems,
    menuNote: typeof value.menuNote === "string" ? cleanLine(value.menuNote, MENU_NOTE_MAX) : base.menuNote,
    poster: sanitizePoster(value.poster),
    signAlign: value.signAlign === "center" ? "center" : "left",
    logoMode: value.logoMode === "symbolOnly" ? "symbolOnly" : "full",
    logoTransparent: value.logoTransparent === true,
    logoPngSize: value.logoPngSize === "2048" ? "2048" : "1080",
    menuLayout: value.menuLayout === "cards" ? "cards" : "classic",
    posterLayout: value.posterLayout === "split" ? "split" : "center",
  };
}

/** 저장소에서 읽은 배열 정리: 잘못된 항목 제외, ID 중복 제거, 최대 10개 */
export function normalizeProjects(raw: unknown): { projects: BrandProject[]; dropped: number } {
  if (!Array.isArray(raw)) return { projects: [], dropped: 0 };
  const seen = new Set<string>();
  const projects: BrandProject[] = [];
  let dropped = 0;
  for (const item of raw) {
    const project = normalizeProject(item);
    if (!project || seen.has(project.id) || projects.length >= MAX_PROJECTS) {
      dropped += 1;
      continue;
    }
    seen.add(project.id);
    projects.push(project);
  }
  return { projects, dropped };
}

export type ProjectPatch = Partial<Omit<BrandProject, "id" | "createdAt" | "updatedAt">>;

/**
 * 프로젝트를 patch로 갱신한다.
 * 팔레트·글자색·배경색이 바뀌면 contrastAcknowledged를 다시 false로 돌린다(D11).
 */
export function applyProjectPatch(
  project: BrandProject,
  patch: ProjectPatch,
  now: number = Date.now(),
): BrandProject {
  const next: BrandProject = { ...project, ...patch, updatedAt: now };

  if (patch.name !== undefined) next.name = cleanText(patch.name, NAME_MAX);
  if (patch.slogan !== undefined) next.slogan = cleanText(patch.slogan, SLOGAN_MAX);
  if (patch.keywords !== undefined) {
    next.keywords = [
      normalizeKeyword(patch.keywords[0] ?? ""),
      normalizeKeyword(patch.keywords[1] ?? ""),
    ];
  }
  if (patch.variant !== undefined) {
    next.variant = Math.min(MAX_VARIANT, Math.max(0, Math.floor(patch.variant)));
  }
  if (patch.customPalette !== undefined && isPaletteTokens(patch.customPalette)) {
    next.customPalette = cleanTokens(patch.customPalette) as PaletteTokens;
  }
  if (patch.paletteId !== undefined) {
    next.paletteId = getPaletteById(patch.paletteId)?.id ?? null;
  }
  if (patch.symbol !== undefined) next.symbol = sanitizeSymbol(patch.symbol);
  if (patch.menuItems !== undefined) {
    next.menuItems = patch.menuItems
      .map((item, index) => sanitizeMenuItem(item, index))
      .filter((item): item is MenuItem => item !== null)
      .slice(0, 8);
  }
  if (patch.poster !== undefined) next.poster = sanitizePoster(patch.poster);
  if (patch.menuNote !== undefined) next.menuNote = cleanText(patch.menuNote, MENU_NOTE_MAX);
  if (patch.logoPngSize !== undefined) {
    next.logoPngSize = patch.logoPngSize === "2048" ? "2048" : "1080";
  }

  const colorsTouched = patch.paletteId !== undefined || patch.customPalette !== undefined;
  if (colorsTouched && patch.contrastAcknowledged === undefined) {
    const before = effectiveTokens(project);
    const after = effectiveTokens(next);
    if (before.text !== after.text || before.background !== after.background) {
      next.contrastAcknowledged = false;
    }
  }
  return next;
}

/** 10개 상한 확인용: 가장 오래전에 수정한 브랜드 (updatedAt 최소, 같으면 먼저 만든 것) */
export function findOldestProject(projects: BrandProject[]): BrandProject | undefined {
  if (projects.length === 0) return undefined;
  return projects.reduce((oldest, current) => {
    if (current.updatedAt < oldest.updatedAt) return current;
    if (current.updatedAt === oldest.updatedAt && current.createdAt < oldest.createdAt) {
      return current;
    }
    return oldest;
  });
}

/** 이름 후보의 "직접 정하기"에서 쓰는 도우미: 이름 길이 */
export function nameLength(name: string): number {
  return charLength(name);
}

export { isPriceLike, PALETTE_TOKEN_NAMES };
