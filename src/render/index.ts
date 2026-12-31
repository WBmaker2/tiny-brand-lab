import type { BrandProject, TemplateId } from "../domain/types";
import { renderBannerTemplate } from "./banner-template";
import { renderCardTemplate } from "./card-template";
import { renderGuideTemplate } from "./guide-template";
import { renderLogoTemplate } from "./logo-template";
import { renderMenuTemplate } from "./menu-template";
import { renderPosterTemplate } from "./poster-template";
import { renderSignTemplate } from "./sign-template";
import { renderStoryTemplate } from "./story-template";
import type { TemplateRenderResult } from "./types";

export { renderBannerTemplate } from "./banner-template";
export { renderCardTemplate } from "./card-template";
export { renderGuideTemplate } from "./guide-template";
export { renderLogoTemplate } from "./logo-template";
export { renderMenuTemplate } from "./menu-template";
export { renderPosterTemplate } from "./poster-template";
export { renderSignTemplate } from "./sign-template";
export { renderStoryTemplate } from "./story-template";
export type { TemplateRenderResult } from "./types";

/** 활성 템플릿을 렌더한다. 미리보기·PNG·인쇄가 모두 이 함수를 쓴다 */
export function renderTemplate(project: BrandProject, template: TemplateId): TemplateRenderResult {
  switch (template) {
    case "sign":
      return renderSignTemplate(project);
    case "logo":
      return renderLogoTemplate(project);
    case "menu":
      return renderMenuTemplate(project);
    case "poster":
      return renderPosterTemplate(project);
    case "guide":
      return renderGuideTemplate(project);
    case "card":
      return renderCardTemplate(project);
    case "story":
      return renderStoryTemplate(project);
    case "banner":
      return renderBannerTemplate(project);
    default:
      return renderSignTemplate(project);
  }
}

/** 템플릿 노드를 축소해서 보여 주는 스케일 컨테이너 (비율 유지) */
export function createScaledPreview(
  project: BrandProject,
  template: TemplateId,
): { stage: HTMLElement; scaler: HTMLElement; templateEl: HTMLElement; result: TemplateRenderResult } {
  const result = renderTemplate(project, template);
  const width = Number.parseFloat(result.el.style.width) || 1200;
  const height = Number.parseFloat(result.el.style.height) || 400;
  const stage = document.createElement("div");
  stage.className = "preview-stage";
  stage.style.aspectRatio = `${width} / ${height}`;
  const scaler = document.createElement("div");
  scaler.className = "preview-scaler";
  scaler.style.width = `${width}px`;
  scaler.style.height = `${height}px`;
  scaler.appendChild(result.el);
  stage.appendChild(scaler);
  return { stage, scaler, templateEl: result.el, result };
}
