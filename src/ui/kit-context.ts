import type { ProjectPatch } from "../domain/brand";
import type { BrandProject } from "../domain/types";

/** 키트 편집 화면의 조각(컨트롤)들이 공유하는 도우미 */
export type KitControlContext = {
  getProject: () => BrandProject;
  /** 프로젝트를 patch로 바꾼다. 바꾼 뒤 스크린리더에 알릴 문장이 있으면 announce에 넣는다 */
  update: (patch: ProjectPatch, announceText?: string) => void;
  /** aria-live 영역에 안내 문장을 넣는다 */
  announce: (message: string) => void;
};

export type KitControl = {
  el: HTMLElement;
  /** 저장소 상태가 바뀔 때마다 호출해 화면 값을 맞춘다 */
  sync: (project: BrandProject) => void;
};
