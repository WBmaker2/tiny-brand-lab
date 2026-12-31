import {
  BLOCKED_NAMES,
  blockedNameHint,
  modifiers,
  modifierFeel,
  safeFallbackNames,
  suffixFeel,
  toneLabel,
  toneSuffixes,
  TONE_SUFFIXES,
} from "../data/naming";
import { BLOCKED_NAMES_EN } from "../data/en";
import { L } from "../i18n/lang";
import type { NameCandidate, NamePattern, Tone } from "./types";
import {
  charLength,
  normalizeKeyword,
  normalizeNameInput,
  NAME_MAX,
  sliceChars,
} from "./text";

export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = NAME_MAX;
/** `다른 느낌 보기`로 이동할 수 있는 마지막 변형 번호(0부터 시작) */
export const MAX_VARIANT = 30;

/** 32비트 FNV-1a 해시 */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** 시드 고정 난수 생성기 (0 이상 1 미만) */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toMatchKey(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}_]/gu, "");
}

// 차단 목록은 한국어·영어를 항상 함께 검사한다(어느 언어에서든 "Starbucks"·"스타벅스" 차단).
const BLOCKED_KEYS = [...new Set([...BLOCKED_NAMES, ...BLOCKED_NAMES_EN])]
  .map(toMatchKey)
  .filter((k) => k.length > 0);

/** 차단 목록(유명 상표·캐릭터·비속어·차별·정치 선동)에 걸리는지 */
export function isBlockedName(name: string): boolean {
  const key = toMatchKey(name);
  if (!key) return false;
  return BLOCKED_KEYS.some((blocked) => key.includes(blocked));
}

/** 같은 글자가 공백을 빼고 세 번 이어지는지 (예: "구구구") */
export function hasTripleRepeat(name: string): boolean {
  const chars = [...toMatchKey(name)];
  for (let i = 2; i < chars.length; i += 1) {
    if (chars[i] === chars[i - 1] && chars[i] === chars[i - 2]) return true;
  }
  return false;
}

const ALLOWED_NAME_RE = /^[가-힣a-zA-Z0-9 ]+$/;

export type CustomNameResult =
  | { ok: true; normalized: string }
  | { ok: false; reason: string };

/** 직접 정하는 이름 검증 (2~12자, 한글·영문·숫자·공백 1칸, 차단 목록) */
export function validateCustomName(raw: string): CustomNameResult {
  const normalized = normalizeNameInput(raw);
  const length = charLength(normalized);
  if (length === 0) {
    return { ok: false, reason: L("이름을 입력해 주세요.", "Please enter a name.") };
  }
  if (length < MIN_NAME_LENGTH) {
    return {
      ok: false,
      reason: L("이름은 2자 이상이어야 해요.", "Names need at least 2 characters."),
    };
  }
  if (length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      reason: L("이름은 12자까지 쓸 수 있어요.", "Names can be up to 12 characters."),
    };
  }
  if (!ALLOWED_NAME_RE.test(normalized)) {
    return {
      ok: false,
      reason: L(
        "이름에는 한글, 영문, 숫자, 공백만 쓸 수 있어요.",
        "Use only Korean or English letters, numbers, and spaces.",
      ),
    };
  }
  if (hasTripleRepeat(normalized)) {
    return {
      ok: false,
      reason: L(
        "같은 글자를 세 번 이어 쓰지는 말아 주세요.",
        "Please don't repeat the same character three times in a row.",
      ),
    };
  }
  if (isBlockedName(normalized)) {
    return {
      ok: false,
      reason: L(
        `다른 이름을 생각해 보세요. ${blockedNameHint()}`,
        `Try another name. ${blockedNameHint()}`,
      ),
    };
  }
  return { ok: true, normalized };
}

const BASE_PATTERNS: NamePattern[] = [
  "kw1+suffix",
  "mod+kw2",
  "kw1+kw2",
  "kw2+kw1",
  "mod+kw1",
];

function shuffled<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickOne<T>(items: T[], rng: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

function buildName(
  pattern: NamePattern,
  k1: string,
  k2: string,
  suffix: string,
  mod: string,
): string | null {
  let name: string;
  switch (pattern) {
    case "kw1+suffix":
      name = `${k1}${suffix}`;
      break;
    case "mod+kw2":
      name = `${mod}${k2}`;
      break;
    case "kw1+kw2":
      name = `${k1}${k2}`;
      break;
    case "kw2+kw1":
      name = `${k2}${k1}`;
      break;
    case "mod+kw1":
      name = `${mod}${k1}`;
      break;
    case "mod+kw1+suffix":
      name = `${mod}${k1}${suffix}`;
      break;
    default:
      return null;
  }
  const length = charLength(name);
  if (length < MIN_NAME_LENGTH || length > MAX_NAME_LENGTH) return null;
  return name;
}

type CandidateMeta = { suffix?: string; mod?: string; safe?: boolean };

function buildFeel(
  pattern: NamePattern,
  meta: CandidateMeta,
  k1: string,
  k2: string,
): string {
  if (meta.safe) {
    return L("어떤 가게에나 어울리는 안전한 이름", "A safe name that suits any shop");
  }
  const modFeel = meta.mod
    ? (modifierFeel(meta.mod) ?? L("정다운", "warm and friendly"))
    : L("정다운", "warm and friendly");
  const sFeel = meta.suffix
    ? (suffixFeel(meta.suffix) ?? L("개성 있는", "one of a kind"))
    : L("개성 있는", "one of a kind");
  let feel: string;
  switch (pattern) {
    case "kw1+suffix":
      feel = L(`${sFeel} 느낌의 짧은 이름`, `${sFeel} short name`);
      break;
    case "mod+kw2":
      feel = L(`${modFeel} 느낌의 이름`, `${modFeel} name`);
      break;
    case "kw1+kw2":
      feel = L(
        `${k1}, ${k2} 두 낱말을 그대로 담은 이름`,
        `Two words joined: ${k1} and ${k2}`,
      );
      break;
    case "kw2+kw1":
      feel = L(
        `${k2} 다음에 ${k1}, 순서를 바꿔 경쾌한 리듬의 이름`,
        `Swapped order: ${k2} then ${k1}`,
      );
      break;
    case "mod+kw1":
      feel = L(`${modFeel} 느낌의 부르기 쉬운 이름`, `${modFeel} easy name`);
      break;
    case "mod+kw1+suffix":
      feel = L(
        `${meta.mod ?? ""}·${k1}·${meta.suffix ?? ""} 느낌을 한데 담은 이름`.replace(
          /^·|·$/g,
          "",
        ),
        `A blend of ${meta.mod ?? ""}, ${k1} and ${meta.suffix ?? ""}`,
      );
      break;
    default:
      feel = L("정다운 느낌의 이름", "A friendly, welcoming name");
  }
  return sliceChars(feel, 40);
}

function buildReason(
  pattern: NamePattern,
  meta: CandidateMeta,
  tone: Tone,
  k1: string,
  k2: string,
): string {
  if (meta.safe) return L("쓰임에 문제가 없는 기본 후보", "Safe default that works anywhere");
  switch (pattern) {
    case "kw1+suffix":
      return L(
        `키워드 ‘${k1}’ + ${toneLabel(tone)} 접미사 ‘-${meta.suffix}’`,
        `Keyword ‘${k1}’ + ${toneLabel(tone)} suffix ‘-${meta.suffix}’`,
      );
    case "mod+kw2":
      return L(
        `수식어 ‘${meta.mod}’ + 키워드 ‘${k2}’`,
        `Modifier ‘${meta.mod}’ + keyword ‘${k2}’`,
      );
    case "kw1+kw2":
      return L(
        `키워드 두 개를 그대로 이어 붙임 (${k1} + ${k2})`,
        `Two keywords joined as-is (${k1} + ${k2})`,
      );
    case "kw2+kw1":
      return L(
        `키워드 순서를 바꿔 리듬을 살림 (${k2} + ${k1})`,
        `Keywords swapped for a bouncy rhythm (${k2} + ${k1})`,
      );
    case "mod+kw1":
      return L(
        `수식어 ‘${meta.mod}’ + 키워드 ‘${k1}’`,
        `Modifier ‘${meta.mod}’ + keyword ‘${k1}’`,
      );
    case "mod+kw1+suffix":
      return L(
        `수식어 ‘${meta.mod}’ + 키워드 ‘${k1}’ + 접미사 ‘-${meta.suffix}’`,
        `Modifier ‘${meta.mod}’ + keyword ‘${k1}’ + suffix ‘-${meta.suffix}’`,
      );
    default:
      return L(
        `키워드 ‘${k1}’, ‘${k2}’ 조합`,
        `Keywords ‘${k1}’ and ‘${k2}’ combined`,
      );
  }
}

function soundHintFor(name: string): string {
  const length = charLength(name.replace(/\s+/g, ""));
  if (length <= 5) return L("짧고 발음하기 쉬워요", "Short and easy to say");
  if (length <= 8) return L("부르기 좋은 길이예요", "A nice length to call out");
  return L("조금 길지만 또렷하게 기억에 남아요", "A bit long, but clear and memorable");
}

function nameKey(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "");
}

/**
 * 이름 후보 5개를 결정적으로 만든다.
 * 같은 키워드·분위기·변형 번호면 항상 같은 5개가 나온다.
 * 지금 언어(한국어·영어)에 맞는 단어 은행을 쓰며, 같은 언어 안에서는 결정적이다.
 */
export function generateNames(input: {
  keywords: [string, string];
  tone: Tone;
  variant: number;
}): NameCandidate[] {
  const defaultK1 = L("우리", "my");
  const defaultK2 = L("가게", "shop");
  const rawK1 = normalizeKeyword(input.keywords?.[0] ?? "") || defaultK1;
  const rawK2 = normalizeKeyword(input.keywords?.[1] ?? "") || defaultK2;
  // 키워드 자체가 차단 목록에 걸리면 이름에는 쓰지 않고 안전한 낱말로 바꾼다.
  const k1 = isBlockedName(rawK1) ? defaultK1 : rawK1;
  const k2 = isBlockedName(rawK2) ? defaultK2 : rawK2;
  const tone: Tone = input.tone in TONE_SUFFIXES ? input.tone : "cute";
  const rawVariant = Number.isFinite(input.variant) ? Math.floor(input.variant) : 0;
  const variant = Math.max(0, rawVariant);

  const seed = fnv1a(JSON.stringify({ k1, k2, tone, variant }));
  const rng = mulberry32(seed);
  const suffixes = toneSuffixes(tone);
  const mods = modifiers();

  type Picked = { name: string; pattern: NamePattern; meta: CandidateMeta };
  const picked: Picked[] = [];
  const used = new Set<string>();

  const tryAdd = (name: string | null, pattern: NamePattern, meta: CandidateMeta): boolean => {
    if (!name) return false;
    const length = charLength(name);
    if (length < MIN_NAME_LENGTH || length > MAX_NAME_LENGTH) return false;
    if (hasTripleRepeat(name)) return false;
    if (isBlockedName(name)) return false;
    const key = nameKey(name);
    if (used.has(key)) return false;
    used.add(key);
    picked.push({ name, pattern, meta });
    return true;
  };

  const order = shuffled(BASE_PATTERNS, rng);
  for (const pattern of order) {
    let added = false;
    for (let attempt = 0; attempt < 10 && !added; attempt += 1) {
      const suffix = pickOne(suffixes, rng);
      const mod = pickOne(mods, rng);
      added = tryAdd(buildName(pattern, k1, k2, suffix, mod), pattern, { suffix, mod });
    }
    if (!added) {
      // 대체 패턴: 수식어 + 키워드1 + 접미사 (12자 이하일 때만)
      for (let attempt = 0; attempt < 10 && !added; attempt += 1) {
        const suffix = pickOne(suffixes, rng);
        const mod = pickOne(mods, rng);
        added = tryAdd(buildName("mod+kw1+suffix", k1, k2, suffix, mod), "mod+kw1+suffix", {
          suffix,
          mod,
        });
      }
    }
  }

  // 패턴으로 5개를 채우지 못했을 때: 키워드 원형 조합 → 수식어 조합
  const fallbackQueue: Array<{ name: string | null; pattern: NamePattern; meta: CandidateMeta }> = [
    { name: `${k1}${k2}`, pattern: "kw1+kw2", meta: {} },
    { name: `${k2}${k1}`, pattern: "kw2+kw1", meta: {} },
  ];
  for (const mod of mods) {
    fallbackQueue.push({ name: `${mod}${k1}`, pattern: "mod+kw1", meta: { mod } });
    fallbackQueue.push({ name: `${mod}${k2}`, pattern: "mod+kw2", meta: { mod } });
    for (const suffix of suffixes) {
      fallbackQueue.push({
        name: `${mod}${k1}${suffix}`,
        pattern: "mod+kw1+suffix",
        meta: { mod, suffix },
      });
    }
  }
  for (const item of fallbackQueue) {
    if (picked.length >= 5) break;
    tryAdd(item.name, item.pattern, item.meta);
  }

  // 그래도 부족하면 분위기별 안전 후보 → 숫자를 붙인 안전 후보(거의 일어나지 않음)
  const safeNames = safeFallbackNames(tone);
  for (const safeName of safeNames) {
    if (picked.length >= 5) break;
    tryAdd(safeName, "kw1+kw2", { safe: true });
  }
  let serial = 2;
  while (picked.length < 5 && serial < 200) {
    const base = sliceChars(safeNames[(serial - 2) % safeNames.length], MAX_NAME_LENGTH - String(serial).length);
    tryAdd(`${base}${serial}`, "kw1+kw2", { safe: true });
    serial += 1;
  }

  return picked.slice(0, 5).map((item, index) => {
    const candidate: NameCandidate = {
      id: `cand-${variant}-${index + 1}`,
      name: item.name,
      feel: buildFeel(item.pattern, item.meta, k1, k2),
      pattern: item.pattern,
      reason: buildReason(item.pattern, item.meta, tone, k1, k2),
      soundHint: soundHintFor(item.name),
    };
    return candidate;
  });
}
