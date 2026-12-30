import { describe, expect, it } from "vitest";
import {
  generateNames,
  hasTripleRepeat,
  isBlockedName,
  MAX_VARIANT,
  validateCustomName,
} from "../../src/domain/naming";
import { charLength, validateKeyword } from "../../src/domain/text";
import { TONE_SUFFIXES } from "../../src/data/naming";
import type { Tone } from "../../src/domain/types";

const TONES: Tone[] = ["cute", "clean", "fun", "traditional"];
const KEYWORD_PAIRS: Array<[string, string]> = [
  ["팝콘", "구름"],
  ["그림", "별"],
  ["커피", "빵"],
  ["숲", "책"],
  ["로봇", "바다"],
  ["별", "꿈"],
  ["coffee", "star"],
  ["꽃", "09"],
  ["팝콘", "팝콘"],
];

describe("generateNames", () => {
  it("키워드·분위기로 후보 5개를 만든다 (고정 스냅샷)", () => {
    const names = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 0 });
    expect(names.map((n) => n.name)).toEqual([
      "팝콘냥",
      "구름팝콘",
      "보들팝콘",
      "팝콘구름",
      "매일구름",
    ]);
    expect(names.map((n) => n.pattern)).toEqual([
      "kw1+suffix",
      "kw2+kw1",
      "mod+kw1",
      "kw1+kw2",
      "mod+kw2",
    ]);
  });

  it("같은 입력·변형이면 항상 같은 결과", () => {
    const a = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 3 });
    const b = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 3 });
    expect(a).toEqual(b);
  });

  it("변형을 바꾸면 후보가 달라진다", () => {
    const a = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 0 });
    const b = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 1 });
    expect(a.map((n) => n.name)).not.toEqual(b.map((n) => n.name));
  });

  it("모든 조합에서 5개·길이 2~12자·중복 없음·3연속 없음·차단어 없음", () => {
    for (const tone of TONES) {
      for (const keywords of KEYWORD_PAIRS) {
        for (let variant = 0; variant <= MAX_VARIANT; variant += 1) {
          const names = generateNames({ keywords, tone, variant });
          expect(names).toHaveLength(5);
          const set = new Set<string>();
          for (const candidate of names) {
            expect(charLength(candidate.name)).toBeGreaterThanOrEqual(2);
            expect(charLength(candidate.name)).toBeLessThanOrEqual(12);
            expect(hasTripleRepeat(candidate.name)).toBe(false);
            expect(isBlockedName(candidate.name)).toBe(false);
            expect(charLength(candidate.feel)).toBeLessThanOrEqual(40);
            expect(candidate.reason.length).toBeGreaterThan(0);
            expect(set.has(candidate.name)).toBe(false);
            set.add(candidate.name);
          }
        }
      }
    }
  });

  it("기본 패턴 5개가 서로 다른 후보로 나오고 키워드·접미사가 규칙대로 붙는다", () => {
    const names = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 0 });
    const patterns = new Set(names.map((n) => n.pattern));
    expect(patterns.size).toBe(5);
    const byPattern = new Map(names.map((n) => [n.pattern, n.name]));
    expect(byPattern.get("kw1+kw2")).toBe("팝콘구름");
    expect(byPattern.get("kw2+kw1")).toBe("구름팝콘");
    const suffixName = byPattern.get("kw1+suffix")!;
    expect(suffixName.startsWith("팝콘")).toBe(true);
    expect(TONE_SUFFIXES.cute.some((s) => suffixName === `팝콘${s}`)).toBe(true);
    const modKw2 = byPattern.get("mod+kw2")!;
    expect(modKw2.endsWith("구름")).toBe(true);
    expect(modKw2.length).toBeGreaterThan(2);
    const modKw1 = byPattern.get("mod+kw1")!;
    expect(modKw1.endsWith("팝콘")).toBe(true);
    for (const candidate of names) {
      expect(candidate.feel.length).toBeGreaterThan(3);
      expect(candidate.soundHint?.length).toBeGreaterThan(0);
    }
  });

  it("입력 키워드의 공백·기호·제어문자를 정리하고 같은 결과를 낸다", () => {
    const cleaned = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 0 });
    const messy = generateNames({
      keywords: [" 팝콘! ", "구\u0000름 "],
      tone: "cute",
      variant: 0,
    });
    expect(messy).toEqual(cleaned);
  });

  it("1글자 키워드·영문·숫자도 5개를 채운다", () => {
    const names = generateNames({ keywords: ["별", "꿈"], tone: "traditional", variant: 0 });
    expect(names).toHaveLength(5);
    for (const n of names) {
      expect(charLength(n.name)).toBeGreaterThanOrEqual(2);
      expect(charLength(n.name)).toBeLessThanOrEqual(12);
    }
    const eng = generateNames({ keywords: ["coffee", "star"], tone: "fun", variant: 0 });
    expect(eng).toHaveLength(5);
  });

  it("차단 목록에 걸리는 키워드는 이름에 쓰지 않는다", () => {
    for (const variant of [0, 1, 2]) {
      const names = generateNames({ keywords: ["애플", "스타벅스"], tone: "cute", variant });
      expect(names).toHaveLength(5);
      for (const n of names) {
        expect(isBlockedName(n.name)).toBe(false);
        expect(n.name).not.toContain("애플");
        expect(n.name).not.toContain("스타벅스");
      }
    }
  });

  it("후보 id는 변형마다 다르다", () => {
    const a = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 0 });
    const b = generateNames({ keywords: ["팝콘", "구름"], tone: "cute", variant: 1 });
    expect(a.map((n) => n.id)).not.toEqual(b.map((n) => n.id));
  });

  it("분위기별 접미사가 비어 있지 않다", () => {
    for (const tone of TONES) {
      expect(TONE_SUFFIXES[tone].length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("isBlockedName", () => {
  it("유명 상표·캐릭터·비속어를 거른다", () => {
    expect(isBlockedName("스타벅스")).toBe(true);
    expect(isBlockedName("스타벅스팝")).toBe(true);
    expect(isBlockedName("피카츄")).toBe(true);
    expect(isBlockedName("시발")).toBe(true);
    expect(isBlockedName("Fuck")).toBe(true);
  });

  it("평범한 이름은 통과한다", () => {
    expect(isBlockedName("구름팝")).toBe(false);
    expect(isBlockedName("별그림 공방")).toBe(false);
    expect(isBlockedName("토스트집")).toBe(false);
    expect(isBlockedName("바비큐")).toBe(false);
  });
});

describe("hasTripleRepeat", () => {
  it("같은 글자 3연속을 잡는다", () => {
    expect(hasTripleRepeat("구구구")).toBe(true);
    expect(hasTripleRepeat("구구 구")).toBe(true);
    expect(hasTripleRepeat("구구팝")).toBe(false);
    expect(hasTripleRepeat("구구구구")).toBe(true);
  });
});

describe("validateCustomName", () => {
  it("1자·13자·빈 값은 거부한다", () => {
    expect(validateCustomName("")).toMatchObject({ ok: false });
    expect(validateCustomName("   ")).toMatchObject({ ok: false });
    expect(validateCustomName("가")).toMatchObject({ ok: false });
    expect(validateCustomName("가나다라마바사아자차카타파")).toMatchObject({ ok: false });
  });

  it("공백을 정리하고 2~12자를 통과시킨다", () => {
    const result = validateCustomName("  별그림   공방  ");
    expect(result).toEqual({ ok: true, normalized: "별그림 공방" });
    expect(validateCustomName("가나")).toEqual({ ok: true, normalized: "가나" });
    expect(validateCustomName("별그림 공방 스튜디오")).toEqual({
      ok: true,
      normalized: "별그림 공방 스튜디오",
    });
  });

  it("허용하지 않는 문자를 거부한다", () => {
    expect(validateCustomName("구름팝!")).toMatchObject({ ok: false });
    expect(validateCustomName("구름_팝")).toMatchObject({ ok: false });
    expect(validateCustomName("구름♥")).toMatchObject({ ok: false });
  });

  it("차단 목록 이름은 이유를 알려 주고 거부한다", () => {
    const result = validateCustomName("스타벅스");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain("다른 이름을 생각해 보세요");
    }
  });

  it("3연속 같은 글자를 거부한다", () => {
    expect(validateCustomName("구구구")).toMatchObject({ ok: false });
  });
});

describe("validateKeyword", () => {
  it("1~6자 한글·영문·숫자를 통과시킨다", () => {
    expect(validateKeyword("팝콘")).toEqual({ ok: true, value: "팝콘" });
    expect(validateKeyword("coffee")).toEqual({ ok: true, value: "coffee" });
    expect(validateKeyword("별1")).toEqual({ ok: true, value: "별1" });
  });

  it("빈 값·7자·기호·공백을 거부한다", () => {
    expect(validateKeyword("")).toMatchObject({ ok: false });
    expect(validateKeyword("가나다라마바사")).toMatchObject({ ok: false });
    expect(validateKeyword("팝 콘")).toMatchObject({ ok: false });
    expect(validateKeyword("팝콘!")).toMatchObject({ ok: false });
  });
});
