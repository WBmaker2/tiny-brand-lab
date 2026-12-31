import { buildFontEmbedCss, loadFontPair, waitForFontsReady } from "../app/fonts";
import { effectiveTokens } from "../domain/palette";
import { LOGO_HD_PIXEL_RATIO, pngFilename, TEMPLATES } from "../domain/templates";
import { dateStamp } from "../domain/text";
import type { BrandProject, TemplateId } from "../domain/types";
import { L } from "../i18n/lang";
import { renderTemplate } from "../render";
import { downloadBlob } from "./download";

export type PngExportOptions = {
  filename?: string;
  /** 파일명 날짜 (테스트에서 고정할 때) */
  date?: Date;
};

export type PngExportResult = {
  filename: string;
  width: number;
  height: number;
  bytes: number;
};

const OFFSCREEN_ID = "png-export-stage";

/** 템플릿별 실제 PNG 배율 (로고 카드는 1080/2048 선택) */
export function pngPixelRatioFor(project: BrandProject, template: TemplateId): number | null {
  const meta = TEMPLATES[template];
  if (meta.pngPixelRatio === null) return null;
  if (template === "logo") {
    return project.logoPngSize === "2048" ? LOGO_HD_PIXEL_RATIO : 1;
  }
  return meta.pngPixelRatio;
}

/**
 * 템플릿을 PNG로 만들어 내려받는다.
 * 1) 폰트 로드 대기 → 2) 화면 밖에 템플릿 렌더 → 3) html-to-image toBlob → 4) 다운로드 → 5) 정리
 */
export async function exportTemplatePng(
  project: BrandProject,
  template: TemplateId,
  options: PngExportOptions = {},
): Promise<PngExportResult> {
  const meta = TEMPLATES[template];
  const pixelRatio = pngPixelRatioFor(project, template);
  if (pixelRatio === null) {
    throw new Error(
      L(
        `${meta.label}은(는) PNG로 저장할 수 없어요. 인쇄로 저장해 주세요.`,
        `${meta.label} can't be saved as PNG. Please print it instead.`,
      ),
    );
  }
  const transparent = template === "logo" && project.logoTransparent;

  await loadFontPair(project.fontPair);
  await waitForFontsReady();
  // 폰트를 data URL로 심은 CSS를 미리 만든다 → html-to-image가 따로 폰트를 fetch하지 않아
  // 오프라인·엄격한 CSP에서도 같은 글꼴로 PNG가 만들어진다.
  const fontEmbedCSS = await buildFontEmbedCss(project.fontPair);

  const rendered = renderTemplate(project, template);
  const host = document.createElement("div");
  host.id = OFFSCREEN_ID;
  // display:none이면 레이아웃이 계산되지 않으므로 화면 밖에 둔다
  Object.assign(host.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: `${meta.width}px`,
    height: `${meta.height}px`,
    pointerEvents: "none",
    zIndex: "-1",
    opacity: "0",
  });
  host.setAttribute("aria-hidden", "true");
  host.appendChild(rendered.el);
  document.body.appendChild(host);

  try {
    // html-to-image는 PNG를 만들 때만 불러온다(첫 화면 전송량을 줄이기 위해)
    const { toBlob } = await import("html-to-image");
    // 레이아웃과 글꼴 적용을 한 프레임 기다린다
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
    });
    const blob = await toBlob(rendered.el, {
      pixelRatio,
      backgroundColor: transparent ? undefined : effectiveTokens(project).background,
      cacheBust: false,
      width: meta.width,
      height: meta.height,
      style: { margin: "0", transform: "none" },
      fontEmbedCSS,
      skipFonts: Boolean(fontEmbedCSS),
    });
    if (!blob) throw new Error(L("이미지 변환 결과가 비어 있어요.", "The image conversion returned an empty result."));
    const filename = options.filename ?? pngFilename(template, dateStamp(options.date ?? new Date()));
    downloadBlob(blob, filename);
    return {
      filename,
      width: Math.round(meta.width * pixelRatio),
      height: Math.round(meta.height * pixelRatio),
      bytes: blob.size,
    };
  } finally {
    host.remove();
  }
}
