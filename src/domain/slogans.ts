import { SHORT_SLOGAN_TEMPLATES, SLOGAN_TEMPLATES } from "../data/slogans";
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
 */
export function suggestSlogans(input: SloganInput): string[] {
  const name = normalizeWhitespace(input.name) || "우리 브랜드";
  const k1 = normalizeKeyword(input.keywords[0] ?? "") || "우리";
  const k2 = normalizeKeyword(input.keywords[1] ?? "") || "가게";
  const templates = SLOGAN_TEMPLATES[input.tone] ?? SLOGAN_TEMPLATES.cute;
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
  for (const template of SHORT_SLOGAN_TEMPLATES) {
    if (result.length >= 3) break;
    const text = fillTemplate(template, name, k1, k2);
    if ([...text].length <= SLOGAN_MAX) push(text);
  }
  const simple = [`${name}, 반가워요`, `${name}에 어서 오세요`, `${k2}와 함께하는 ${name}`];
  for (const text of simple) {
    if (result.length >= 3) break;
    push(text);
  }
  return result.slice(0, 3);
}
