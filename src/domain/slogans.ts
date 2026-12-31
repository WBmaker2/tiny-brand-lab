import { shortSloganTemplates, sloganTemplates } from "../data/slogans";
import { L } from "../i18n/lang";
import { normalizeKeyword, normalizeWhitespace, SLOGAN_MAX, sliceChars } from "./text";
import type { Tone, UseCase } from "./types";
import { fnv1a } from "./naming";

export type SloganInput = {
  name: string;
  keywords: [string, string];
  tone: Tone;
  useCase?: UseCase;
};

function fillTemplate(template: string, name: string, k1: string, k2: string): string {
  return normalizeWhitespace(
    template
      .replaceAll("{name}", name)
      .replaceAll("{k1}", k1)
      .replaceAll("{k2}", k2),
  );
}

/**
 * 이름·키워드·분위기로 슬로건 3개를 제안한다.
 * 30자를 넘는 문구는 건너뛰고, 짧은 대체 문구로 채운다. 결정적이다.
 * 지금 언어(한국어·영어)의 템플릿을 쓰며, 같은 언어 안에서는 결정적이다.
 */
export function suggestSlogans(input: SloganInput): string[] {
  const name = normalizeWhitespace(input.name) || L("우리 브랜드", "My Brand");
  const k1 = normalizeKeyword(input.keywords[0] ?? "") || L("우리", "my");
  const k2 = normalizeKeyword(input.keywords[1] ?? "") || L("가게", "shop");
  const templates = sloganTemplates(input.tone);
  const seed = fnv1a(JSON.stringify({ name, k1, k2, tone: input.tone }));
  const offset = seed % templates.length;

  const result: string[] = [];
  const push = (text: string) => {
    const trimmed = sliceChars(text, SLOGAN_MAX).trim();
    if (trimmed.length >= 2 && !result.includes(trimmed)) result.push(trimmed);
  };

  for (let i = 0; i < templates.length && result.length < 3; i += 1) {
    const text = fillTemplate(templates[(offset + i) % templates.length], name, k1, k2);
    if ([...text].length <= SLOGAN_MAX) push(text);
  }
  for (const template of shortSloganTemplates()) {
    if (result.length >= 3) break;
    const text = fillTemplate(template, name, k1, k2);
    if ([...text].length <= SLOGAN_MAX) push(text);
  }
  const simple = [
    L(`${name}, 반가워요`, `${name}, welcome!`),
    L(`${name}에 어서 오세요`, `${name} says hello`),
    L(`${k2}와 함께하는 ${name}`, `${k2} with ${name}`),
  ];
  for (const text of simple) {
    if (result.length >= 3) break;
    push(text);
  }
  return result.slice(0, 3);
}
