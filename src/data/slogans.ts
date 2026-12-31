import type { Tone } from "../domain/types";
import { isEnglish } from "../i18n/lang";
import { SHORT_SLOGAN_TEMPLATES_EN, SLOGAN_TEMPLATES_EN } from "./en";

/**
 * 슬로건 문구 템플릿. {name}, {k1}, {k2}를 규칙으로 바꿔 끼운다.
 * 조사가 앞말에 따라 달라지는 문구는 피해서 어떤 이름·키워드에도 자연스럽게 붙게 했다.
 */
export const SLOGAN_TEMPLATES: Record<Tone, string[]> = {
  cute: [
    "{name}, 매일 한 조각 행복",
    "{name}에서 {k2} 한 입",
    "{name}, {k1}처럼 폭신폭신",
    "{k1}처럼 귀여운 {name}",
    "한입에 쏙, {name}",
  ],
  clean: [
    "{name}, {k2}의 기준",
    "매일 찾는 {k2}, {name}",
    "{k1}에서 {k2}까지, {name}",
    "{name}: 정직한 {k2}",
    "가장 단정한 선택, {name}",
  ],
  fun: [
    "{k2} 한 조각, {name} 한 스푼",
    "{name}, 오늘도 신나는 {k2}!",
    "{k1} + {k2} = {name}",
    "놀러 오세요, {name}!",
    "{name}에서 {k2} 폭발!",
  ],
  traditional: [
    "{name}, 오래 두고 볼 {k2}",
    "정성 담은 {k1}, {name}",
    "{name}에서 만나는 정겨운 {k2}",
    "천천히 즐기는 {k2}, {name}",
    "한결같은 마음, {name}",
  ],
};

/** 템플릿이 너무 길어 30자를 넘을 때 쓰는 짧은 대체 문구 */
export const SHORT_SLOGAN_TEMPLATES: string[] = [
  "{name}, {k2} 한 조각",
  "{name}과 {k2}",
  "{k1}의 {name}",
];

/** 지금 언어에 맞는 분위기별 슬로건 템플릿 */
export function sloganTemplates(tone: Tone): string[] {
  if (isEnglish()) return SLOGAN_TEMPLATES_EN[tone] ?? SLOGAN_TEMPLATES_EN.cute;
  return SLOGAN_TEMPLATES[tone] ?? SLOGAN_TEMPLATES.cute;
}

/** 지금 언어에 맞는 짧은 대체 슬로건 템플릿 */
export function shortSloganTemplates(): string[] {
  return isEnglish() ? SHORT_SLOGAN_TEMPLATES_EN : SHORT_SLOGAN_TEMPLATES;
}
