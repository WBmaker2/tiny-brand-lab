export type TemplateRenderResult = {
  el: HTMLElement;
  /** 최소 글자 크기로도 다 들어가지 못해 "…"로 잘린 곳이 있을 때 true */
  overflow: boolean;
  warnings: string[];
};
