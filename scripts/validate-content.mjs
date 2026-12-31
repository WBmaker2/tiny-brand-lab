#!/usr/bin/env node
/**
 * 내장 데이터 검증 스크립트 (설계 §4.5).
 * node scripts/validate-content.mjs 로 실행한다. 문제가 있으면 종료 코드 1.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// 데이터 모듈이 확장자 없는 상대 경로(../i18n/lang)를 불러올 때 .ts 파일을 찾도록 돕는다.
// (Vite·TypeScript는 그대로 해석하지만 Node의 네이티브 TS 실행은 확장자가 필요하다.)
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[cm]?[jt]s$/i.test(specifier) && context.parentURL) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const notes = [];

function fail(message) {
  errors.push(message);
}

async function load(relPath) {
  const full = join(root, relPath);
  if (!existsSync(full)) {
    fail(`파일이 없어요: ${relPath}`);
    return {};
  }
  return import(pathToFileURL(full).href);
}

const HEX_RE = /^#[0-9a-f]{6}$/i;
const TONES = ["cute", "clean", "fun", "traditional"];
const USE_CASES = ["classShop", "foodCafe", "clubExhibit", "service", "other"];
const ICON_IDS = [
  "popcorn", "cup", "bread", "book", "pencil", "brush", "star", "heart",
  "cloud", "sun", "moon", "note", "leaf", "flower", "tree", "fruit",
  "robot", "ball", "bike", "camera", "lamp", "box", "wave", "house",
  "icecream", "cake", "cookie", "soup", "noodle", "tea", "candy",
  "rain", "snow", "fire", "wind", "mountain", "sprout",
  "scissors", "ruler", "globe", "puzzle",
  "gamepad", "film", "ticket", "mic",
  "gift", "bag", "shirt",
];
const SYMBOL_TAGS = ["food", "nature", "study", "activity", "life"];
const TOKENS = ["primary", "secondary", "accent", "background", "text"];

function luminance(hex) {
  const body = hex.replace("#", "");
  const channels = [0, 2, 4].map((i) => parseInt(body.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// 1) 추천 키워드 태그 40개
{
  const { KEYWORD_TAGS } = await load("src/data/tags.ts");
  if (!Array.isArray(KEYWORD_TAGS)) {
    fail("tags.ts: KEYWORD_TAGS 배열이 없어요.");
  } else {
    if (KEYWORD_TAGS.length !== 40) fail(`태그는 40개여야 해요. (지금 ${KEYWORD_TAGS.length}개)`);
    const set = new Set(KEYWORD_TAGS);
    if (set.size !== KEYWORD_TAGS.length) fail("태그에 중복이 있어요.");
    for (const tag of KEYWORD_TAGS) {
      if (typeof tag !== "string" || !/^[가-힣a-zA-Z0-9]{1,6}$/.test(tag)) {
        fail(`태그 형식이 올바르지 않아요: ${JSON.stringify(tag)}`);
      }
    }
  }
}

// 2) 이름 단어 은행·차단 목록
{
  const naming = await load("src/data/naming.ts");
  const { TONE_LABELS, TONE_SUFFIXES, SUFFIX_FEEL, MODIFIERS, MODIFIER_FEEL, BLOCKED_NAMES, BLOCKED_NAME_HINT } = naming;
  for (const tone of TONES) {
    if (!TONE_LABELS?.[tone]) fail(`분위기 이름이 없어요: ${tone}`);
    const suffixes = TONE_SUFFIXES?.[tone];
    if (!Array.isArray(suffixes) || suffixes.length < 5) {
      fail(`분위기 ${tone}의 접미사가 5개 미만이에요.`);
      continue;
    }
    if (new Set(suffixes).size !== suffixes.length) fail(`분위기 ${tone}의 접미사에 중복이 있어요.`);
    for (const suffix of suffixes) {
      if (!SUFFIX_FEEL?.[suffix]) fail(`접미사 ‘${suffix}’의 느낌 설명이 없어요.`);
      if (typeof suffix !== "string" || suffix.length < 1 || suffix.length > 5) {
        fail(`접미사 길이가 이상해요: ${suffix}`);
      }
    }
  }
  if (!Array.isArray(MODIFIERS) || MODIFIERS.length < 8) fail("수식어가 8개 미만이에요.");
  else {
    if (new Set(MODIFIERS).size !== MODIFIERS.length) fail("수식어에 중복이 있어요.");
    for (const mod of MODIFIERS) {
      if (typeof mod !== "string" || mod.length < 2 || mod.length > 4) fail(`수식어는 2~4자여야 해요: ${mod}`);
      if (!MODIFIER_FEEL?.[mod]) fail(`수식어 ‘${mod}’의 느낌 설명이 없어요.`);
    }
  }
  if (!Array.isArray(BLOCKED_NAMES) || BLOCKED_NAMES.length < 30) {
    fail("차단 목록이 비어 있거나 너무 짧아요.");
  } else {
    const lowered = BLOCKED_NAMES.map((w) => String(w).toLowerCase());
    if (new Set(lowered).size !== lowered.length) {
      const dup = lowered.filter((w, i) => lowered.indexOf(w) !== i);
      fail(`차단 목록에 중복이 있어요: ${[...new Set(dup)].join(", ")}`);
    }
    for (const word of BLOCKED_NAMES) {
      if (typeof word !== "string" || word.trim().length < 1) fail(`차단 목록 항목이 비어 있어요: ${JSON.stringify(word)}`);
    }
    for (const must of ["스타벅스", "피카츄", "시발"]) {
      if (!lowered.includes(must)) fail(`차단 목록에 꼭 있어야 할 항목이 없어요: ${must}`);
    }
  }
  if (typeof BLOCKED_NAME_HINT !== "string" || BLOCKED_NAME_HINT.length < 10) {
    fail("차단 안내 문구가 없어요.");
  }
}

// 3) 팔레트 12종·5색 hex
{
  const { PALETTES } = await load("src/data/palettes.ts");
  if (!Array.isArray(PALETTES)) fail("palettes.ts: PALETTES 배열이 없어요.");
  else {
    if (PALETTES.length !== 24) fail(`팔레트는 24종이어야 해요. (지금 ${PALETTES.length}종)`);
    const ids = new Set();
    const names = new Set();
    let lowText = 0;
    let lowAccent = 0;
    for (const palette of PALETTES) {
      if (!palette.id || ids.has(palette.id)) fail(`팔레트 ID가 없거나 겹쳐요: ${palette.id}`);
      if (!palette.name || names.has(palette.name)) fail(`팔레트 이름이 없거나 겹쳐요: ${palette.name}`);
      ids.add(palette.id);
      names.add(palette.name);
      if (!palette.feel || palette.feel.length < 4) fail(`팔레트 ‘${palette.name}’에 느낌 설명이 없어요.`);
      for (const token of TOKENS) {
        const hex = palette.tokens?.[token];
        if (!HEX_RE.test(String(hex))) fail(`팔레트 ‘${palette.name}’의 ${token} 색이 hex가 아니에요: ${hex}`);
      }
      for (const useCase of palette.useCases ?? []) {
        if (!USE_CASES.includes(useCase)) fail(`팔레트 ‘${palette.name}’에 알 수 없는 업종: ${useCase}`);
      }
      for (const tone of palette.tones ?? []) {
        if (!TONES.includes(tone)) fail(`팔레트 ‘${palette.name}’에 알 수 없는 분위기: ${tone}`);
      }
      if (Object.keys(palette.tokens ?? {}).length !== 5) fail(`팔레트 ‘${palette.name}’의 토큰은 5개여야 해요.`);
      if (HEX_RE.test(palette.tokens.text) && HEX_RE.test(palette.tokens.background)) {
        if (ratio(palette.tokens.text, palette.tokens.background) < 4.5) lowText += 1;
        if (ratio(palette.tokens.accent, palette.tokens.background) < 3) lowAccent += 1;
      }
    }
    if (lowText < 1) fail("대비 경고를 경험할 수 있게 text/background 대비가 낮은 팔레트가 1종 이상 있어야 해요.");
    if (lowText > 2) fail(`의도적으로 낮은 팔레트가 너무 많아요: ${lowText}종`);
    if (lowAccent < 1) fail("accent/background 대비가 낮은 팔레트가 1종 이상 있어야 해요.");
    notes.push(`팔레트 24종 (의도적 저대비: text ${lowText}종, accent ${lowAccent}종)`);
  }
}

// 4) 폰트 4종·OFL 라이선스 파일·실제 파일
{
  const { FONT_PAIRS, FONT_FAMILIES, familiesForPair } = await load("src/data/fonts.ts");
  if (!Array.isArray(FONT_PAIRS) || FONT_PAIRS.length !== 6) {
    fail(`폰트 페어는 6종이어야 해요. (지금 ${FONT_PAIRS?.length ?? 0}종)`);
  } else {
    const pairIds = FONT_PAIRS.map((p) => p.id);
    if (new Set(pairIds).size !== 6 || !TONES.every((t) => pairIds.includes(t))) {
      fail(`폰트 페어 ID가 6종(분위기 4종 포함)과 맞지 않아요: ${pairIds.join(", ")}`);
    }
    const usedFamilies = new Set();
    for (const pair of FONT_PAIRS) {
      if (!pair.name || !pair.feel) fail(`폰트 페어 ‘${pair.id}’에 이름·느낌 설명이 없어요.`);
      const families = familiesForPair(pair.id);
      if (families.length === 0) fail(`폰트 페어 ‘${pair.id}’에 가족 이름이 없어요.`);
      for (const family of families) usedFamilies.add(family);
    }
    for (const familyId of usedFamilies) {
      const family = FONT_FAMILIES?.[familyId];
      if (!family) {
        fail(`폰트 가족 정보가 없어요: ${familyId}`);
        continue;
      }
      const woff2 = join(root, "public", family.file);
      if (!existsSync(woff2)) {
        fail(`폰트 파일이 없어요: public/${family.file}`);
      } else {
        const size = statSync(woff2).size;
        if (size < 10_000) fail(`폰트 파일이 너무 작아요: public/${family.file} (${size} bytes)`);
        if (family.bytes !== size) {
          notes.push(`폰트 용량 기록이 실제와 달라요: ${familyId} 기록 ${family.bytes}, 실제 ${size}`);
        }
        const head = readFileSync(woff2).subarray(0, 4).toString("ascii");
        if (head !== "wOF2") fail(`woff2 파일이 아니에요: public/${family.file}`);
      }
      const ofl = join(root, "public", dirname(family.file), "OFL.txt");
      if (!existsSync(ofl)) {
        fail(`OFL 라이선스 파일이 없어요: public/${dirname(family.file)}/OFL.txt`);
      } else {
        const text = readFileSync(ofl, "utf8");
        if (!/SIL OPEN FONT LICENSE|Open Font License/i.test(text)) {
          fail(`OFL.txt 내용이 라이선스 전문 같지 않아요: ${familyId}`);
        }
      }
      if (family.license !== "OFL-1.1") fail(`폰트 라이선스 표기가 OFL-1.1이 아니에요: ${familyId}`);
      if (!/^https:\/\/github\.com\/google\/fonts\//.test(family.source ?? "")) {
        fail(`폰트 출처가 공식 배포처가 아니에요: ${familyId}`);
      }
    }
    notes.push(`폰트 6종·woff2 ${usedFamilies.size}개 파일·OFL.txt 확인`);
  }
}

// 5) 아이콘 24종: ID·이름·태그·외부 참조 금지
{
  const { SYMBOL_ICONS, ICON_VIEWBOX, ICON_STROKE_WIDTH } = await load("src/data/icons.ts");
  if (!Array.isArray(SYMBOL_ICONS) || SYMBOL_ICONS.length !== 48) {
    fail(`아이콘은 48종이어야 해요. (지금 ${SYMBOL_ICONS?.length ?? 0}종)`);
  } else {
    if (ICON_VIEWBOX !== "0 0 64 64") fail("아이콘 viewBox는 0 0 64 64여야 해요.");
    if (!(ICON_STROKE_WIDTH > 0)) fail("아이콘 선 굵기가 없어요.");
    const ids = SYMBOL_ICONS.map((icon) => icon.id);
    const names = SYMBOL_ICONS.map((icon) => icon.name);
    if (new Set(ids).size !== ids.length) fail("아이콘 ID에 중복이 있어요.");
    if (new Set(names).size !== names.length) fail("아이콘 이름에 중복이 있어요.");
    const missing = ICON_IDS.filter((id) => !ids.includes(id));
    const extra = ids.filter((id) => !ICON_IDS.includes(id));
    if (missing.length) fail(`빠진 아이콘이 있어요: ${missing.join(", ")}`);
    if (extra.length) fail(`정의에 없는 아이콘이 있어요: ${extra.join(", ")}`);
    const banned = [/<image/i, /\bhref\s*=/i, /xlink/i, /url\s*\(/i, /https?:\/\//i, /@import/i, /<script/i, /\son\w+\s*=/i, /<foreignObject/i, /data:/i];
    for (const icon of SYMBOL_ICONS) {
      if (typeof icon.body !== "string" || icon.body.trim().length < 10) {
        fail(`아이콘 ‘${icon.id}’의 그림이 비어 있어요.`);
        continue;
      }
      for (const pattern of banned) {
        if (pattern.test(icon.body)) fail(`아이콘 ‘${icon.id}’에 외부 참조·금지 태그가 있어요: ${pattern}`);
      }
      if (!SYMBOL_TAGS.includes(icon.tag)) fail(`아이콘 ‘${icon.id}’의 태그가 올바르지 않아요: ${icon.tag}`);
      if (!/^[가-힣]{1,5}$/.test(icon.name)) fail(`아이콘 ‘${icon.id}’의 이름이 한글 1~5자가 아니에요.`);
      if (!Array.isArray(icon.keywords) || icon.keywords.length === 0) {
        fail(`아이콘 ‘${icon.id}’에 검색 키워드가 없어요.`);
      }
    }
    notes.push("아이콘 48종 (ID·이름 중복 없음, 외부 참조 없음)");
  }
}

// 6) 슬로건 템플릿
{
  const { SLOGAN_TEMPLATES, SHORT_SLOGAN_TEMPLATES } = await load("src/data/slogans.ts");
  for (const tone of TONES) {
    const list = SLOGAN_TEMPLATES?.[tone];
    if (!Array.isArray(list) || list.length < 3) fail(`슬로건 템플릿이 부족해요: ${tone}`);
    else if (new Set(list).size !== list.length) fail(`슬로건 템플릿에 중복이 있어요: ${tone}`);
  }
  const all = [...Object.values(SLOGAN_TEMPLATES ?? {}).flat(), ...(SHORT_SLOGAN_TEMPLATES ?? [])];
  for (const token of ["{name}", "{k2}"]) {
    if (!all.some((tpl) => tpl.includes(token))) fail(`슬로건 템플릿에 ${token} 자리표시자가 없어요.`);
  }
  if (!(SHORT_SLOGAN_TEMPLATES?.length >= 1)) fail("짧은 슬로건 대체 템플릿이 없어요.");
}

// 7) 템플릿 5종 정의·렌더 파일
{
  const registry = join(root, "src/domain/templates.ts");
  if (!existsSync(registry)) fail("src/domain/templates.ts 가 없어요.");
  else {
    const text = readFileSync(registry, "utf8");
    for (const id of ["sign", "logo", "menu", "poster", "guide", "card", "story", "banner"]) {
      if (!new RegExp(`\\b${id}:\\s*\\{`).test(text)) fail(`템플릿 정의가 없어요: ${id}`);
    }
    if (!/width:\s*1200,\s*\n\s*height:\s*400/.test(text)) fail("간판 크기(1200×400) 정의가 없어요.");
    if (!/width:\s*1080,\s*\n\s*height:\s*1080/.test(text)) fail("로고 카드 크기(1080×1080) 정의가 없어요.");
    if (!/width:\s*794,\s*\n\s*height:\s*1123/.test(text)) fail("A4 템플릿 크기(794×1123) 정의가 없어요.");
  }
  for (const file of ["sign", "logo", "menu", "poster", "guide", "card", "story", "banner"]) {
    if (!existsSync(join(root, `src/render/${file}-template.ts`))) {
      fail(`템플릿 렌더 파일이 없어요: src/render/${file}-template.ts`);
    }
  }
}

// 8) 업데이트 내역·라이선스 문서
{
  for (const doc of ["docs/UPDATELOG.md", "docs/LICENSES.md", "docs/design/tiny-brand-lab.md", "docs/plans/tiny-brand-lab-implementation-plan.md"]) {
    if (!existsSync(join(root, doc))) fail(`문서가 없어요: ${doc}`);
  }
  const updatelog = existsSync(join(root, "docs/UPDATELOG.md"))
    ? readFileSync(join(root, "docs/UPDATELOG.md"), "utf8")
    : "";
  if (!/^## \d{4}-\d{2}-\d{2}/m.test(updatelog)) fail("docs/UPDATELOG.md 에 날짜 섹션이 없어요.");
}

if (errors.length > 0) {
  console.error(`\n내장 데이터 검증 실패 (${errors.length}건)`);
  for (const error of errors) console.error(`  ✗ ${error}`);
  process.exit(1);
}

console.log("내장 데이터 검증 통과");
for (const note of notes) console.log(`  · ${note}`);
console.log("  · 태그 40종, 이름 단어 은행·차단 목록, 슬로건 템플릿, 템플릿 5종, 문서 확인");
