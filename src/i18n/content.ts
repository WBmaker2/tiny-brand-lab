import { EN } from "../data/en";
import type { FontFamilyId } from "../data/fonts";
import type { SymbolIcon } from "../data/icons";
import type { FontPairId, Palette, TemplateId } from "../domain/types";
import { getLanguage } from "./lang";

/**
 * 내장 데이터의 언어별 이름·느낌을 읽는 도우미.
 * 영어 번역이 없으면 한국어 원문으로 자연스럽게 대체된다.
 */

function en(): boolean {
  return getLanguage() === "en";
}

export function localizedPaletteName(palette: Pick<Palette, "id" | "name">): string {
  return en() ? (EN.palettes[palette.id]?.name ?? palette.name) : palette.name;
}

export function localizedPaletteFeel(palette: Pick<Palette, "id" | "feel">): string {
  return en() ? (EN.palettes[palette.id]?.feel ?? palette.feel) : palette.feel;
}

export function localizedIconName(icon: Pick<SymbolIcon, "id" | "name">): string {
  return en() ? (EN.icons[icon.id]?.name ?? icon.name) : icon.name;
}

export function localizedIconKeywords(icon: Pick<SymbolIcon, "id" | "keywords">): string[] {
  return en() ? (EN.icons[icon.id]?.keywords ?? icon.keywords) : icon.keywords;
}

export function localizedIconTag(tag: string, fallback: string): string {
  return en() ? (EN.iconTags[tag] ?? fallback) : fallback;
}

export function localizedFontPairName(id: FontPairId, fallback: string): string {
  return en() ? (EN.fontPairs[id]?.name ?? fallback) : fallback;
}

export function localizedFontPairFeel(id: FontPairId, fallback: string): string {
  return en() ? (EN.fontPairs[id]?.feel ?? fallback) : fallback;
}

export function localizedFontDescription(id: FontFamilyId, fallback: string): string {
  return en() ? (EN.fontFamilies[id] ?? fallback) : fallback;
}

export function localizedTemplateLabel(id: TemplateId, fallback: string): string {
  return en() ? (EN.templates[id]?.label ?? fallback) : fallback;
}

export function localizedTemplateDescription(id: TemplateId, fallback: string): string {
  return en() ? (EN.templates[id]?.description ?? fallback) : fallback;
}
