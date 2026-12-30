import { validateCustomName } from "./naming";
import { effectiveTokens, paletteWarnings } from "./palette";
import type { BrandProject, TemplateId } from "./types";
import { charLength, josa, normalizeWhitespace } from "./text";

/**
 * A4(210×297mm @96dpi) 노드 794×1123px 기준 PNG 1240×1754 배율.
 * html-to-image는 결과 픽셀을 내림하므로 세로가 정확히 1754가 되도록 1754/1123을 쓴다.
 * (가로: 794 × 1754/1123 = 1240.14 → 1240)
 */
export const A4_PNG_PIXEL_RATIO = 1754 / 1123;
/** 로고 카드 노드 1080×1080 기준 고해상도 PNG 2048×2048 배율 (D6) */
export const LOGO_HD_PIXEL_RATIO = 2048 / 1080;
/** 간판 노드 1200×400 기준 2배 PNG 2400×800 */
export const SIGN_PNG_PIXEL_RATIO = 2;

export type TemplateIdAll = TemplateId;

export type TemplateMeta = {
  id: TemplateId;
  label: string;
  /** 탭·미리보기 설명 */
  description: string;
  /** 템플릿 노드의 CSS px 크기 */
  width: number;
  height: number;
  ratioLabel: string;
  /** PNG 저장 시 노드에 곱하는 배율. null이면 PNG를 만들지 않는다(가이드 카드는 인쇄 전용) */
  pngPixelRatio: number | null;
  printable: boolean;
};

export const TEMPLATE_IDS: TemplateId[] = ["sign", "logo", "menu", "poster", "guide"];

export const TEMPLATES: Record<TemplateId, TemplateMeta> = {
  sign: {
    id: "sign",
    label: "간판",
    description: "가게 간판 (가로 3:1, 1200×400)",
    width: 1200,
    height: 400,
    ratioLabel: "3:1",
    pngPixelRatio: SIGN_PNG_PIXEL_RATIO,
    printable: false,
  },
  logo: {
    id: "logo",
    label: "로고 카드",
    description: "로고 카드 (정사각형 1:1, 1080×1080)",
    width: 1080,
    height: 1080,
    ratioLabel: "1:1",
    pngPixelRatio: LOGO_HD_PIXEL_RATIO,
    printable: false,
  },
  menu: {
    id: "menu",
    label: "메뉴판",
    description: "메뉴판 (A4 세로)",
    width: 794,
    height: 1123,
    ratioLabel: "A4",
    pngPixelRatio: A4_PNG_PIXEL_RATIO,
    printable: true,
  },
  poster: {
    id: "poster",
    label: "포스터",
    description: "행사·전시 포스터 (A4 세로)",
    width: 794,
    height: 1123,
    ratioLabel: "A4",
    pngPixelRatio: A4_PNG_PIXEL_RATIO,
    printable: true,
  },
  guide: {
    id: "guide",
    label: "브랜드 가이드",
    description: "브랜드 가이드 카드 (A4 세로)",
    width: 794,
    height: 1123,
    ratioLabel: "A4",
    pngPixelRatio: null,
    printable: true,
  },
};

export function getTemplate(id: TemplateId): TemplateMeta {
  return TEMPLATES[id];
}

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && (TEMPLATE_IDS as string[]).includes(value);
}

export type ExportKind = "png" | "print";

export type ExportCheck = {
  ok: boolean;
  /** 내보낼 수 없을 때의 이유 한 문장 */
  reason?: string;
  /** 막지는 않지만 알려 줄 문장들 (예: 비어 있는 포스터 항목) */
  notices: string[];
  /** 대비가 낮은데 아직 확인하지 않았을 때 true → 내보내기 전 확인 모달 */
  needsContrastConfirm: boolean;
};

export const MENU_MIN_ITEMS = 3;
export const MENU_MAX_ITEMS = 8;

/** 메뉴판을 내보내기 어려운 이유 목록 (없으면 빈 배열) */
export function menuIssues(project: BrandProject): string[] {
  const issues: string[] = [];
  const count = project.menuItems.length;
  if (count < MENU_MIN_ITEMS) {
    issues.push(`메뉴를 ${MENU_MIN_ITEMS}개 이상 채워 주세요. (지금 ${count}개)`);
  }
  if (count > MENU_MAX_ITEMS) {
    issues.push(`메뉴는 ${MENU_MAX_ITEMS}개까지 넣을 수 있어요.`);
  }
  project.menuItems.forEach((item, index) => {
    const label = `${index + 1}번 메뉴`;
    const name = normalizeWhitespace(item.name);
    if (name.length === 0) issues.push(`${label} 이름을 입력해 주세요.`);
    else if (charLength(name) > 20) issues.push(`${label} 이름은 20자까지 쓸 수 있어요.`);
    if (!isValidMenuPrice(item.price)) {
      issues.push(`${label} 가격은 숫자나 ‘문의’로 적어 주세요.`);
    }
    if (charLength(normalizeWhitespace(item.description)) > 30) {
      issues.push(`${label} 설명은 30자까지 쓸 수 있어요.`);
    }
  });
  return issues;
}

export function isValidMenuPrice(price: string): boolean {
  const trimmed = price.trim();
  if (trimmed === "문의") return true;
  return /^\d{1,9}$/.test(trimmed.replace(/[,\s]/g, ""));
}

/** 포스터에서 비어 있는 선택 항목의 이름 (인쇄 전 안내용, D10) */
export function posterEmptyFields(project: BrandProject): string[] {
  const labels: Array<[keyof BrandProject["poster"], string]> = [
    ["intro", "한 줄 소개"],
    ["date", "날짜"],
    ["time", "시간"],
    ["place", "장소"],
  ];
  const empty: string[] = [];
  for (const [key, label] of labels) {
    if (normalizeWhitespace(project.poster[key]).length === 0) empty.push(label);
  }
  return empty;
}

export function isPosterTitleValid(project: BrandProject): boolean {
  const title = normalizeWhitespace(project.poster.eventTitle);
  return title.length > 0 && charLength(title) <= 30;
}

/** 템플릿 내보내기 가능 여부·확인 필요 여부 */
export function checkExport(
  project: BrandProject,
  template: TemplateId,
  kind: ExportKind,
  options: { contrastWarnings?: boolean } = {},
): ExportCheck {
  const meta = TEMPLATES[template];
  const notices: string[] = [];
  const tokens = effectiveTokens(project);
  const textIssue = paletteWarnings(tokens).find((issue) => issue.token === "text");
  const contrastLow = Boolean(textIssue?.low);
  const contrastWarnings = options.contrastWarnings ?? true;
  const needsContrastConfirm =
    contrastLow && contrastWarnings && !project.contrastAcknowledged;

  if (kind === "png" && meta.pngPixelRatio === null) {
    return {
      ok: false,
      reason: `${meta.label} 카드는 인쇄로만 저장할 수 있어요.`,
      notices,
      needsContrastConfirm,
    };
  }
  if (kind === "print" && !meta.printable) {
    return {
      ok: false,
      reason: `${meta.label}${josa(meta.label, "은/는")} PNG로 저장해 주세요.`,
      notices,
      needsContrastConfirm,
    };
  }

  const nameCheck = validateCustomName(project.name);
  if (!nameCheck.ok) {
    return {
      ok: false,
      reason: `브랜드 이름을 확인해 주세요. ${nameCheck.reason}`,
      notices,
      needsContrastConfirm,
    };
  }

  if (template === "menu") {
    const issues = menuIssues(project);
    if (issues.length > 0) {
      return {
        ok: false,
        reason: issues[0],
        notices: issues.slice(1),
        needsContrastConfirm,
      };
    }
  }

  if (template === "poster") {
    if (!isPosterTitleValid(project)) {
      const title = normalizeWhitespace(project.poster.eventTitle);
      return {
        ok: false,
        reason:
          title.length === 0
            ? "포스터에 넣을 행사 제목을 입력해 주세요."
            : "행사 제목은 30자까지 쓸 수 있어요.",
        notices,
        needsContrastConfirm,
      };
    }
    const empty = posterEmptyFields(project);
    if (empty.length > 0) {
      notices.push(`비어 있어서 넣지 않는 항목: ${empty.join(", ")}`);
    }
  }

  return { ok: true, notices, needsContrastConfirm };
}

/** PNG 파일명: tiny-brand_{template}_{YYYYMMDD}.png */
export function pngFilename(template: TemplateId, stamp: string): string {
  return `tiny-brand_${template}_${stamp}.png`;
}
