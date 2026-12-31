import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  BLOCKED_NAMES_EN,
  BLOCKED_NAME_HINT_EN,
  EN,
  KEYWORD_TAGS_EN,
  MODIFIER_FEEL_EN,
  MODIFIERS_EN,
  SAFE_FALLBACK_NAMES_EN,
  SHORT_SLOGAN_TEMPLATES_EN,
  SLOGAN_TEMPLATES_EN,
  SUFFIX_FEEL_EN,
  TONE_DESCRIPTIONS_EN,
  TONE_LABELS_EN,
  TONE_SUFFIXES_EN,
} from "../../src/data/en";
import { FONT_FAMILIES, FONT_PAIRS } from "../../src/data/fonts";
import { SYMBOL_ICONS, SYMBOL_TAG_LABELS } from "../../src/data/icons";
import {
  BLOCKED_NAMES,
  BLOCKED_NAME_HINT,
  blockedNameHint,
  blockedNames,
  MODIFIER_FEEL,
  MODIFIERS,
  modifierFeel,
  modifiers,
  SUFFIX_FEEL,
  suffixFeel,
  TONE_DESCRIPTIONS,
  toneDescription,
  TONE_LABELS,
  toneLabel,
  TONE_SUFFIXES,
  toneSuffixes,
} from "../../src/data/naming";
import { PALETTES } from "../../src/data/palettes";
import { SHORT_SLOGAN_TEMPLATES, sloganTemplates, shortSloganTemplates, SLOGAN_TEMPLATES } from "../../src/data/slogans";
import { getKeywordTags, KEYWORD_TAGS } from "../../src/data/tags";
import {
  cloneProject,
  createProjectFromDraft,
  DEFAULT_MENU_NOTE,
  defaultMenuItems,
  defaultMenuNote,
  formatPrice,
  LAYOUT_LABELS,
  normalizePrice,
  PATTERN_LABELS,
  SYMBOL_BADGE_LABELS,
  SYMBOL_COLOR_LABELS,
  SYMBOL_SIZE_LABELS,
  USE_CASE_LABELS,
} from "../../src/domain/brand";
import {
  generateNames,
  isBlockedName,
  MAX_VARIANT,
  validateCustomName,
} from "../../src/domain/naming";
import { suggestSlogans } from "../../src/domain/slogans";
import {
  checkExport,
  getTemplate,
  posterEmptyFields,
  TEMPLATE_IDS,
  TEMPLATES,
} from "../../src/domain/templates";
import { charLength } from "../../src/domain/text";
import type { Tone } from "../../src/domain/types";
import { setLanguage } from "../../src/i18n/lang";

const TONES: Tone[] = ["cute", "clean", "fun", "traditional"];
const HANGUL_RE = /[가-힣]/;

function hasHangul(value: unknown): boolean {
  return typeof value === "string" && HANGUL_RE.test(value);
}

describe("영어 내장 데이터 표 (EN)", () => {
  beforeEach(() => setLanguage("en"));
  afterEach(() => setLanguage("ko"));

  it("팔레트 24종·아이콘 48종·폰트 6+6종·템플릿 8종·태그 5종을 모두 덮는다", () => {
    expect(Object.keys(EN.palettes)).toHaveLength(24);
    expect(new Set(Object.keys(EN.palettes))).toEqual(new Set(PALETTES.map((p) => p.id)));
    const paletteNames = new Set<string>();
    for (const palette of PALETTES) {
      const entry = EN.palettes[palette.id];
      expect(entry).toBeTruthy();
      expect(entry.name.length).toBeGreaterThan(1);
      expect(entry.feel.split(/\s+/).length).toBeGreaterThanOrEqual(3);
      expect(hasHangul(entry.name)).toBe(false);
      expect(hasHangul(entry.feel)).toBe(false);
      expect(paletteNames.has(entry.name)).toBe(false);
      paletteNames.add(entry.name);
    }

    expect(Object.keys(EN.icons)).toHaveLength(48);
    expect(new Set(Object.keys(EN.icons))).toEqual(new Set(SYMBOL_ICONS.map((i) => i.id)));
    const iconNames = new Set<string>();
    for (const icon of SYMBOL_ICONS) {
      const entry = EN.icons[icon.id];
      expect(entry).toBeTruthy();
      expect(entry.name.length).toBeGreaterThan(1);
      expect(entry.keywords.length).toBeGreaterThanOrEqual(3);
      expect(entry.keywords.length).toBeLessThanOrEqual(4);
      for (const keyword of entry.keywords) {
        expect(typeof keyword).toBe("string");
        expect(keyword.trim().length).toBeGreaterThan(0);
        expect(hasHangul(keyword)).toBe(false);
      }
      expect(iconNames.has(entry.name)).toBe(false);
      iconNames.add(entry.name);
    }

    expect(Object.keys(EN.iconTags)).toEqual(["food", "nature", "study", "activity", "life"]);
    for (const tag of Object.keys(EN.iconTags)) {
      expect(EN.iconTags[tag].length).toBeGreaterThan(1);
      expect(hasHangul(EN.iconTags[tag])).toBe(false);
    }

    expect(Object.keys(EN.fontPairs)).toEqual([
      "clean",
      "cute",
      "fun",
      "traditional",
      "batang",
      "dohyeon",
    ]);
    for (const pair of FONT_PAIRS) {
      const entry = EN.fontPairs[pair.id];
      expect(entry).toBeTruthy();
      expect(entry.name.length).toBeGreaterThan(1);
      expect(entry.feel.split(/\s+/).length).toBeGreaterThanOrEqual(2);
      expect(hasHangul(entry.name)).toBe(false);
      expect(hasHangul(entry.feel)).toBe(false);
    }

    expect(Object.keys(EN.fontFamilies)).toHaveLength(6);
    expect(new Set(Object.keys(EN.fontFamilies))).toEqual(new Set(Object.keys(FONT_FAMILIES)));
    for (const familyId of Object.keys(FONT_FAMILIES)) {
      const description = EN.fontFamilies[familyId];
      expect(description.length).toBeGreaterThan(10);
      expect(hasHangul(description)).toBe(false);
    }

    expect(Object.keys(EN.templates)).toHaveLength(8);
    expect(new Set(Object.keys(EN.templates))).toEqual(new Set(TEMPLATE_IDS));
    expect(EN.templates.sign.label).toBe("Sign");
    expect(EN.templates.logo.label).toBe("Logo Card");
    expect(EN.templates.menu.label).toBe("Menu");
    expect(EN.templates.poster.label).toBe("Poster");
    expect(EN.templates.guide.label).toBe("Brand Guide");
    expect(EN.templates.card.label).toBe("Business Card");
    expect(EN.templates.story.label).toBe("SNS Story");
    expect(EN.templates.banner.label).toBe("Banner");
    for (const id of TEMPLATE_IDS) {
      const entry = EN.templates[id];
      expect(entry.label.length).toBeGreaterThan(0);
      expect(entry.description.length).toBeGreaterThan(5);
      expect(hasHangul(entry.label)).toBe(false);
      expect(hasHangul(entry.description)).toBe(false);
    }
  });

  it("영어 추천 태그 40개: 1~6자 영문·숫자, 중복 없음 / 한국어 태그는 그대로", () => {
    const tags = getKeywordTags();
    expect(tags).toHaveLength(40);
    expect(tags).toEqual(KEYWORD_TAGS_EN);
    expect(new Set(tags).size).toBe(40);
    for (const tag of tags) {
      expect(tag).toMatch(/^[A-Za-z0-9]{1,6}$/);
    }
    setLanguage("ko");
    expect(getKeywordTags()).toEqual(KEYWORD_TAGS);
    expect(getKeywordTags()[0]).toBe("팝콘");
  });

  it("영어 이름 단어 은행: 접미사·수식어·느낌·안전 후보가 서로 맞물린다", () => {
    for (const tone of TONES) {
      const suffixes = TONE_SUFFIXES_EN[tone];
      expect(suffixes.length).toBeGreaterThanOrEqual(5);
      expect(new Set(suffixes).size).toBe(suffixes.length);
      for (const suffix of suffixes) {
        expect(suffix).toMatch(/^[a-z]{2,6}$/);
        expect(SUFFIX_FEEL_EN[suffix]?.length).toBeGreaterThan(3);
      }
      expect(SAFE_FALLBACK_NAMES_EN[tone].length).toBeGreaterThanOrEqual(3);
      for (const safe of SAFE_FALLBACK_NAMES_EN[tone]) {
        expect(charLength(safe)).toBeGreaterThanOrEqual(2);
        expect(charLength(safe)).toBeLessThanOrEqual(12);
        expect(hasHangul(safe)).toBe(false);
        expect(isBlockedName(safe)).toBe(false);
      }
    }
    expect(MODIFIERS_EN).toHaveLength(16);
    expect(new Set(MODIFIERS_EN).size).toBe(MODIFIERS_EN.length);
    for (const mod of MODIFIERS_EN) {
      expect(mod).toMatch(/^[A-Za-z]{3,6}$/);
      expect(MODIFIER_FEEL_EN[mod]?.length).toBeGreaterThan(3);
    }
    for (const tone of TONES) {
      expect(TONE_LABELS_EN[tone].length).toBeGreaterThan(1);
      expect(TONE_DESCRIPTIONS_EN[tone].length).toBeGreaterThan(3);
      expect(hasHangul(TONE_LABELS_EN[tone])).toBe(false);
      expect(hasHangul(TONE_DESCRIPTIONS_EN[tone])).toBe(false);
      expect(SLOGAN_TEMPLATES_EN[tone]).toHaveLength(5);
      expect(new Set(SLOGAN_TEMPLATES_EN[tone]).size).toBe(5);
    }
    expect(SHORT_SLOGAN_TEMPLATES_EN.length).toBeGreaterThanOrEqual(1);
  });

  it("영어 차단 목록: 30개 이상, 소문자 고유, 필수 항목 포함 / 안내 문구", () => {
    expect(BLOCKED_NAMES_EN.length).toBeGreaterThanOrEqual(30);
    expect(new Set(BLOCKED_NAMES_EN).size).toBe(BLOCKED_NAMES_EN.length);
    for (const word of BLOCKED_NAMES_EN) {
      expect(word).toBe(word.toLowerCase());
      expect(word.trim().length).toBeGreaterThan(0);
    }
    for (const must of ["starbucks", "pikachu", "fuck"]) {
      expect(BLOCKED_NAMES_EN).toContain(must);
    }
    expect(BLOCKED_NAME_HINT_EN.length).toBeGreaterThan(10);
    expect(hasHangul(BLOCKED_NAME_HINT_EN)).toBe(false);
    // 한국어 원문 export는 그대로 유지된다.
    expect(typeof BLOCKED_NAME_HINT).toBe("string");
    expect(BLOCKED_NAME_HINT).toContain("사용 중인");
    expect(BLOCKED_NAMES.length).toBeGreaterThanOrEqual(30);
  });

  it("동적 조회 함수가 현재 언어를 따른다", () => {
    // en
    expect(blockedNames()).toEqual(BLOCKED_NAMES_EN);
    expect(blockedNameHint()).toBe(BLOCKED_NAME_HINT_EN);
    expect(toneSuffixes("cute")).toEqual(TONE_SUFFIXES_EN.cute);
    expect(modifiers()).toEqual(MODIFIERS_EN);
    expect(modifierFeel("Daily")).toBe(MODIFIER_FEEL_EN.Daily);
    expect(suffixFeel("pop")).toBe(SUFFIX_FEEL_EN.pop);
    expect(toneLabel("cute")).toBe("Cute");
    expect(toneDescription("cute")).toBe(TONE_DESCRIPTIONS_EN.cute);
    expect(sloganTemplates("cute")).toEqual(SLOGAN_TEMPLATES_EN.cute);
    expect(shortSloganTemplates()).toEqual(SHORT_SLOGAN_TEMPLATES_EN);

    setLanguage("ko");
    expect(blockedNames()).toEqual(BLOCKED_NAMES);
    expect(blockedNameHint()).toBe(BLOCKED_NAME_HINT);
    expect(toneSuffixes("cute")).toEqual(TONE_SUFFIXES.cute);
    expect(toneSuffixes("cute")).toContain("팝");
    expect(modifiers()).toEqual(MODIFIERS);
    expect(modifierFeel("매일")).toBe(MODIFIER_FEEL["매일"]);
    expect(suffixFeel("팝")).toBe(SUFFIX_FEEL["팝"]);
    expect(toneLabel("cute")).toBe("귀여움");
    expect(toneDescription("cute")).toBe(TONE_DESCRIPTIONS.cute);
    expect(sloganTemplates("cute")).toEqual(SLOGAN_TEMPLATES.cute);
    expect(shortSloganTemplates()).toEqual(SHORT_SLOGAN_TEMPLATES);
  });
});

describe("언어에 따라 바뀌는 내장 데이터 프록시", () => {
  afterEach(() => setLanguage("ko"));

  it("팔레트·아이콘·폰트·템플릿·라벨이 ko/en 사이에서 즉시 바뀐다", () => {
    const palette = PALETTES.find((p) => p.id === "butter-popcorn")!;
    const icon = SYMBOL_ICONS.find((i) => i.id === "popcorn")!;
    const pair = FONT_PAIRS.find((p) => p.id === "cute")!;
    const family = FONT_FAMILIES["Gowun Dodum"];
    const template = TEMPLATES.poster;

    // ko 기본값
    expect(palette.name).toBe("버터 팝콘");
    expect(palette.feel).toBe("노릇하고 고소한 노란빛");
    expect(icon.name).toBe("팝콘");
    expect(icon.keywords).toContain("팝콘");
    expect(SYMBOL_TAG_LABELS.food).toBe("음식");
    expect(pair.name).toBe("주아 + 고운돋움");
    expect(family.description).toContain("고딕체");
    expect(template.label).toBe("포스터");
    expect(TEMPLATES.guide.label).toBe("브랜드 가이드");
    expect(getTemplate("card").label).toBe("명함");
    expect(TONE_LABELS.cute).toBe("귀여움");
    expect(USE_CASE_LABELS.classShop).toBe("학급 가게·축제 부스");
    expect(LAYOUT_LABELS.horizontal).toBe("가로형 (심볼 + 이름)");
    expect(PATTERN_LABELS.stripes).toBe("줄무늬");
    expect(SYMBOL_SIZE_LABELS.md).toBe("보통");
    expect(SYMBOL_BADGE_LABELS.rounded).toBe("둥근 사각형");
    expect(SYMBOL_COLOR_LABELS.accent).toBe("포인트색");
    expect(PALETTES).toHaveLength(24);
    expect(SYMBOL_ICONS).toHaveLength(48);
    expect(Object.keys(palette)).toEqual(["id", "name", "feel", "tokens", "useCases", "tones"]);

    setLanguage("en");
    expect(palette.name).toBe("Butter Popcorn");
    expect(palette.feel).not.toBe("노릇하고 고소한 노란빛");
    expect(palette.id).toBe("butter-popcorn");
    expect(palette.tokens.background).toBe("#fff6e0");
    expect(icon.name).toBe("Popcorn");
    expect(icon.keywords).toEqual(EN.icons.popcorn.keywords);
    expect(icon.id).toBe("popcorn");
    expect(icon.body).toContain("<path");
    expect(SYMBOL_TAG_LABELS.food).toBe("Food");
    expect(SYMBOL_TAG_LABELS.nature).toBe("Nature");
    expect(pair.name).toBe("Jua + Gowun Dodum");
    expect(pair.feel).toBe("Rounded and adorable");
    expect(pair.titleFamily).toBe("Jua");
    expect(family.description).toBe(EN.fontFamilies["Gowun Dodum"]);
    expect(family.bytes).toBe(445816);
    expect(template.label).toBe("Poster");
    expect(template.description).toContain("poster");
    expect(template.width).toBe(794);
    expect(TEMPLATES.guide.label).toBe("Brand Guide");
    expect(getTemplate("card").label).toBe("Business Card");
    expect(TEMPLATES.banner.label).toBe("Banner");
    expect(TONE_LABELS.cute).toBe("Cute");
    expect(TONE_DESCRIPTIONS.cute).toBe(TONE_DESCRIPTIONS_EN.cute);
    expect(USE_CASE_LABELS.classShop).toBe("Class shop · Festival booth");
    expect(USE_CASE_LABELS.other).toBe("Other");
    expect(LAYOUT_LABELS.horizontal).toBe("Horizontal (symbol + name)");
    expect(LAYOUT_LABELS.wordmarkOnly).toBe("Wordmark only");
    expect(PATTERN_LABELS.stripes).toBe("Stripes");
    expect(SYMBOL_SIZE_LABELS.md).toBe("Medium");
    expect(SYMBOL_BADGE_LABELS.rounded).toBe("Rounded square");
    expect(SYMBOL_COLOR_LABELS.accent).toBe("Accent");
    expect(Object.keys(palette)).toHaveLength(6);

    setLanguage("ko");
    expect(palette.name).toBe("버터 팝콘");
    expect(template.label).toBe("포스터");
    expect(icon.name).toBe("팝콘");
    expect(pair.name).toBe("주아 + 고운돋움");
  });
});

describe("영어 모드 이름 생성·검증", () => {
  beforeEach(() => setLanguage("en"));
  afterEach(() => setLanguage("ko"));

  it("영어 후보 5개: 고유, 2~12자, 한글 없음, 결정적, 변형·분위기마다 다름", () => {
    const base = generateNames({ keywords: ["Coffee", "Flower"], tone: "cute", variant: 0 });
    expect(base).toHaveLength(5);
    expect(new Set(base.map((n) => n.name)).size).toBe(5);
    for (const [index, candidate] of base.entries()) {
      expect(charLength(candidate.name)).toBeGreaterThanOrEqual(2);
      expect(charLength(candidate.name)).toBeLessThanOrEqual(12);
      expect(candidate.name).toMatch(/^[A-Za-z0-9 ]+$/);
      expect(hasHangul(candidate.name)).toBe(false);
      expect(hasHangul(candidate.feel)).toBe(false);
      expect(hasHangul(candidate.reason)).toBe(false);
      expect(hasHangul(candidate.soundHint ?? "")).toBe(false);
      expect(charLength(candidate.feel)).toBeGreaterThan(3);
      expect(charLength(candidate.feel)).toBeLessThanOrEqual(40);
      expect(candidate.reason.length).toBeGreaterThan(0);
      expect(candidate.soundHint?.length).toBeGreaterThan(0);
      expect(candidate.id).toBe(`cand-0-${index + 1}`);
      expect(isBlockedName(candidate.name)).toBe(false);
    }
    // 같은 입력이면 항상 같다
    expect(generateNames({ keywords: ["Coffee", "Flower"], tone: "cute", variant: 0 })).toEqual(base);
    // 변형을 바꾸면 달라진다
    const variant1 = generateNames({ keywords: ["Coffee", "Flower"], tone: "cute", variant: 1 });
    expect(variant1.map((n) => n.name)).not.toEqual(base.map((n) => n.name));
    expect(variant1[0].id).toBe("cand-1-1");
    // 분위기를 바꾸면 달라진다
    const clean = generateNames({ keywords: ["Coffee", "Flower"], tone: "clean", variant: 0 });
    expect(clean.map((n) => n.name)).not.toEqual(base.map((n) => n.name));
    // 이유 문장에 영어 분위기 이름이 들어간다
    const suffixCandidate = base.find((n) => n.pattern === "kw1+suffix")!;
    expect(suffixCandidate.reason).toContain("Cute");
    expect(suffixCandidate.reason).toContain("Coffee");
  });

  it("모든 분위기·키워드·변형에서 5개를 채운다", () => {
    const pairs: Array<[string, string]> = [
      ["Coffee", "Star"],
      ["Flower", "Garden"],
      ["Pop", "Cloud"],
      ["my", "shop"],
      ["coffee", "star"],
      ["Starbucks", "Pokemon"],
      ["A", "B"],
      ["123", "Tea"],
    ];
    for (const tone of TONES) {
      for (const keywords of pairs) {
        for (let variant = 0; variant <= MAX_VARIANT; variant += 1) {
          const names = generateNames({ keywords, tone, variant });
          expect(names).toHaveLength(5);
          const seen = new Set<string>();
          for (const candidate of names) {
            expect(charLength(candidate.name)).toBeGreaterThanOrEqual(2);
            expect(charLength(candidate.name)).toBeLessThanOrEqual(12);
            expect(seen.has(candidate.name.toLowerCase())).toBe(false);
            seen.add(candidate.name.toLowerCase());
            expect(isBlockedName(candidate.name)).toBe(false);
            expect(hasHangul(candidate.name)).toBe(false);
            expect(candidate.id).toBe(`cand-${variant}-${names.indexOf(candidate) + 1}`);
          }
        }
      }
    }
  });

  it("차단 목록 키워드는 영어 모드에서도 이름에 쓰지 않는다", () => {
    for (const variant of [0, 1, 2]) {
      const names = generateNames({ keywords: ["Starbucks", "Pokemon"], tone: "clean", variant });
      expect(names).toHaveLength(5);
      for (const candidate of names) {
        expect(candidate.name.toLowerCase()).not.toContain("starbucks");
        expect(candidate.name.toLowerCase()).not.toContain("pokemon");
      }
    }
  });

  it("차단 검사는 한국어·영어 목록을 항상 함께 본다", () => {
    expect(isBlockedName("Starbucks")).toBe(true);
    expect(isBlockedName("Starbucks Coffee")).toBe(true);
    expect(isBlockedName("스타벅스")).toBe(true);
    expect(isBlockedName("피카츄")).toBe(true);
    expect(isBlockedName("Fuck")).toBe(true);
    expect(isBlockedName("안전한 구름팝")).toBe(false);
    expect(isBlockedName("CoffeePop")).toBe(false);
    setLanguage("ko");
    expect(isBlockedName("Starbucks")).toBe(true);
    expect(isBlockedName("Pikachu Latte")).toBe(true);
  });

  it("validateCustomName 영어 오류 문장", () => {
    const empty = validateCustomName("   ");
    expect(empty).toEqual({ ok: false, reason: "Please enter a name." });

    const short = validateCustomName("A");
    expect(short.ok).toBe(false);
    if (!short.ok) {
      expect(short.reason).toContain("at least 2");
      expect(hasHangul(short.reason)).toBe(false);
    }

    const long = validateCustomName("Abcdefghijklm");
    expect(long.ok).toBe(false);
    if (!long.ok) expect(long.reason).toContain("12");

    const badChars = validateCustomName("Coffee!!");
    expect(badChars.ok).toBe(false);
    if (!badChars.ok) expect(badChars.reason).toContain("letters");

    const triple = validateCustomName("Baaa");
    expect(triple.ok).toBe(false);
    if (!triple.ok) expect(triple.reason).toContain("three times");

    const blocked = validateCustomName("Starbucks");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.reason).toContain("Try another name");
      expect(blocked.reason).toContain(BLOCKED_NAME_HINT_EN);
      expect(hasHangul(blocked.reason)).toBe(false);
      // 안내 문구는 차단 목록 자체를 노출하지 않는다
      expect(blocked.reason.toLowerCase()).not.toContain("starbucks");
    }
    // 긴 차단 이름도 영어 이유와 함께 거부된다 (12자 제한이 먼저 걸린다)
    const longBlocked = validateCustomName("Starbucks Coffee");
    expect(longBlocked.ok).toBe(false);
    if (!longBlocked.ok) {
      expect(longBlocked.reason).toContain("12");
      expect(hasHangul(longBlocked.reason)).toBe(false);
    }

    const blockedKo = validateCustomName("스타벅스");
    expect(blockedKo.ok).toBe(false);
    if (!blockedKo.ok) {
      expect(blockedKo.reason).toContain("Try another name");
      expect(hasHangul(blockedKo.reason)).toBe(false);
    }

    expect(validateCustomName("  Coffee   Pop ")).toEqual({
      ok: true,
      normalized: "Coffee Pop",
    });
  });
});

describe("영어 모드 슬로건", () => {
  beforeEach(() => setLanguage("en"));
  afterEach(() => setLanguage("ko"));

  it("영어 슬로건 3개: 30자 이하, 중복 없음, 한글 없음, 결정적", () => {
    const cases: Array<{ name: string; keywords: [string, string] }> = [
      { name: "CoffeePop", keywords: ["Coffee", "Flower"] },
      { name: "CuddleShop", keywords: ["Pop", "Cloud"] },
      { name: "CoffeeFlower", keywords: ["Coffee", "Flower"] },
    ];
    for (const input of cases) {
      for (const tone of TONES) {
        const result = suggestSlogans({ ...input, tone });
        expect(result).toHaveLength(3);
        expect(new Set(result).size).toBe(3);
        for (const slogan of result) {
          expect(charLength(slogan)).toBeLessThanOrEqual(30);
          expect(charLength(slogan)).toBeGreaterThanOrEqual(2);
          expect(slogan).not.toContain("{");
          expect(hasHangul(slogan)).toBe(false);
        }
        expect(suggestSlogans({ ...input, tone })).toEqual(result);
      }
    }
    const withName = suggestSlogans({ name: "CoffeePop", keywords: ["Coffee", "Flower"], tone: "cute" });
    expect(withName.some((s) => s.includes("CoffeePop"))).toBe(true);
  });

  it("한국어 모드에서는 한국어 슬로건이 나온다", () => {
    setLanguage("ko");
    const result = suggestSlogans({ name: "구름팝", keywords: ["팝콘", "구름"], tone: "cute" });
    expect(result).toHaveLength(3);
    expect(result.some((s) => hasHangul(s))).toBe(true);
  });
});

describe("영어 모드 템플릿·브랜드 기본값", () => {
  beforeEach(() => setLanguage("en"));
  afterEach(() => setLanguage("ko"));

  it("checkExport·menuIssues·posterEmptyFields가 영어 문장을 돌려준다", () => {
    const base = createProjectFromDraft(
      { useCase: "classShop", keywords: ["Coffee", "Flower"], tone: "cute", variant: 0 },
      "CoffeePop",
      "generated",
      { now: 1000, id: "b-en" },
    );
    expect(base.menuItems.map((i) => i.name)).toEqual(["Signature", "Popular", "New"]);
    expect(base.menuNote).toBe(defaultMenuNote());
    expect(base.menuNote).not.toBe(DEFAULT_MENU_NOTE);
    expect(hasHangul(base.menuNote)).toBe(false);

    const guidePng = checkExport(base, "guide", "png");
    expect(guidePng.ok).toBe(false);
    expect(guidePng.reason).toBe("Brand Guide can only be saved as a print.");

    const signPrint = checkExport(base, "sign", "print");
    expect(signPrint.ok).toBe(false);
    expect(signPrint.reason).toBe("Sign can only be saved as a PNG.");

    const twoItems = { ...base, menuItems: base.menuItems.slice(0, 2) };
    const menuBlocked = checkExport(twoItems, "menu", "print");
    expect(menuBlocked.ok).toBe(false);
    expect(menuBlocked.reason).toContain("at least 3");
    expect(hasHangul(menuBlocked.reason ?? "")).toBe(false);

    const badPrice = {
      ...base,
      menuItems: [
        { ...base.menuItems[0], price: "free" },
        base.menuItems[1],
        base.menuItems[2],
      ],
    };
    const priceBlocked = checkExport(badPrice, "menu", "print");
    expect(priceBlocked.ok).toBe(false);
    expect(priceBlocked.reason).toContain("price");
    expect(hasHangul(priceBlocked.reason ?? "")).toBe(false);

    const noTitle = { ...base, poster: { ...base.poster, eventTitle: "" } };
    const posterBlocked = checkExport(noTitle, "poster", "print");
    expect(posterBlocked.ok).toBe(false);
    expect(posterBlocked.reason).toContain("event title");
    expect(hasHangul(posterBlocked.reason ?? "")).toBe(false);

    const withTitle = {
      ...base,
      poster: { ...base.poster, eventTitle: "Winter Fair", date: "Dec 30" },
    };
    const ok = checkExport(withTitle, "poster", "print");
    expect(ok.ok).toBe(true);
    const noticeText = ok.notices.join(" ");
    expect(noticeText).toContain("Short intro");
    expect(noticeText).toContain("Time");
    expect(noticeText).toContain("Place");
    expect(noticeText).not.toContain("Date");
    expect(hasHangul(noticeText)).toBe(false);
    expect(posterEmptyFields(withTitle)).toEqual(["Short intro", "Time", "Place"]);
  });

  it("기본 메뉴·복제 이름·가격 표시가 언어에 맞게 만들어진다", () => {
    const enItems = defaultMenuItems();
    expect(enItems).toHaveLength(3);
    expect(enItems.map((i) => i.id)).toEqual(["menu-1", "menu-2", "menu-3"]);
    expect(enItems.map((i) => i.name)).toEqual(["Signature", "Popular", "New"]);
    expect(enItems.every((i) => i.price === "문의")).toBe(true);

    expect(normalizePrice("Ask")).toBe("문의");
    expect(normalizePrice("ask us")).toBe("문의");
    expect(normalizePrice("5,000")).toBe("5000");
    expect(normalizePrice("free")).toBeNull();
    expect(formatPrice("5000")).toBe("5,000 won");
    expect(formatPrice("문의")).toBe("Ask us");

    const project = createProjectFromDraft(
      { useCase: "foodCafe", keywords: ["Coffee", "Bread"], tone: "clean", variant: 0 },
      "CoffeeBread",
      "generated",
      { now: 1000, id: "b-copy" },
    );
    const copy = cloneProject(project, { now: 2000, id: "b-copy-2" });
    expect(copy.name).toBe("CoffeeB copy");
    expect(charLength(copy.name)).toBeLessThanOrEqual(12);
    expect(copy.id).toBe("b-copy-2");

    setLanguage("ko");
    expect(defaultMenuItems().map((i) => i.name)).toEqual(["대표 메뉴", "인기 메뉴", "새 메뉴"]);
    expect(defaultMenuNote()).toBe(DEFAULT_MENU_NOTE);
    expect(formatPrice("5000")).toBe("5,000원");
    expect(formatPrice("문의")).toBe("문의");
    expect(normalizePrice("Ask")).toBeNull();
    const koCopy = cloneProject(project, { now: 3000, id: "b-copy-3" });
    expect(koCopy.name.endsWith(" 복사")).toBe(true);
    expect(charLength(koCopy.name)).toBeLessThanOrEqual(12);
  });
});
