import type { Tone } from "../domain/types";
import { biRecord, isEnglish } from "../i18n/lang";
import {
  BLOCKED_NAMES_EN,
  BLOCKED_NAME_HINT_EN,
  MODIFIER_FEEL_EN,
  MODIFIERS_EN,
  SAFE_FALLBACK_NAMES_EN,
  SUFFIX_FEEL_EN,
  TONE_DESCRIPTIONS_EN,
  TONE_LABELS_EN,
  TONE_SUFFIXES_EN,
} from "./en";

/** 분위기별 표시 이름 (한국어 원문) */
const TONE_LABELS_KO: Record<Tone, string> = {
  cute: "귀여움",
  clean: "단정",
  fun: "유쾌",
  traditional: "전통",
};

const TONE_DESCRIPTIONS_KO: Record<Tone, string> = {
  cute: "동글동글 포근한 느낌",
  clean: "차분하고 읽기 편한 느낌",
  fun: "발랄하고 장난기 있는 느낌",
  traditional: "정겹고 오래된 느낌",
};

/** 지금 언어에 맞는 분위기 표시 이름 (TONE_LABELS[tone]으로 읽는다) */
export const TONE_LABELS: Record<Tone, string> = biRecord(TONE_LABELS_KO, TONE_LABELS_EN);

/** 지금 언어에 맞는 분위기 설명 (TONE_DESCRIPTIONS[tone]으로 읽는다) */
export const TONE_DESCRIPTIONS: Record<Tone, string> = biRecord(
  TONE_DESCRIPTIONS_KO,
  TONE_DESCRIPTIONS_EN,
);

/** 분위기별 접미사 (이름 끝에 붙는다) — 한국어 원문 */
export const TONE_SUFFIXES: Record<Tone, string[]> = {
  cute: ["팝", "콩", "몽", "푸딩", "토끼", "솜", "방울", "냥"],
  clean: ["공방", "스튜디오", "하우스", "룸", "살롱", "마켓", "클래스"],
  fun: ["클럽", "팩토리", "연구소", "랜드", "실험실", "놀이터", "마켓"],
  traditional: ["당", "헌", "재", "방", "정", "고", "원"],
};

/** 접미사가 주는 느낌 (≤ 40자 문장에 사용) — 한국어 원문 */
export const SUFFIX_FEEL: Record<string, string> = {
  팝: "톡톡 튀는",
  콩: "동글동글 귀여운",
  몽: "몽글몽글 포근한",
  푸딩: "쫀득하고 달콤한",
  토끼: "깡충깡충 발랄한",
  솜: "솜사탕처럼 폭신한",
  방울: "작고 반짝이는",
  냥: "고양이처럼 귀여운",
  공방: "손맛이 느껴지는",
  스튜디오: "단정하고 전문적인",
  하우스: "아늑한",
  룸: "조용하고 아담한",
  살롱: "세련된",
  마켓: "활기찬",
  클래스: "배움이 있는",
  클럽: "신나고 활발한",
  팩토리: "아이디어가 솟는",
  연구소: "엉뚱하고 호기심 많은",
  랜드: "놀이공원처럼 즐거운",
  실험실: "재미있는 실험이 떠오르는",
  놀이터: "왁자지껄 즐거운",
  당: "옛날 가게 같은",
  헌: "고즈넉한",
  재: "차분한",
  방: "아담하고 정다운",
  정: "단정한",
  고: "조용한",
  원: "오래된 멋이 있는",
};

/** 분위기와 무관한 수식어 (2~4자) */
export const MODIFIERS: string[] = [
  "작은",
  "매일",
  "한입",
  "반달",
  "초록",
  "고요한",
  "신나는",
  "우리",
  "햇살",
  "동글",
  "새벽",
  "보들",
  "아기",
  "씩씩한",
  "달빛",
  "소소한",
];

export const MODIFIER_FEEL: Record<string, string> = {
  작은: "작고 소담한",
  매일: "매일 만나고 싶은",
  한입: "한입에 쏙 들어오는",
  반달: "반달처럼 동그란",
  초록: "초록빛처럼 싱그러운",
  고요한: "고요하고 차분한",
  신나는: "신나고 들뜬",
  우리: "우리 것 같은 정다운",
  햇살: "햇살처럼 따뜻한",
  동글: "동글동글 귀여운",
  새벽: "새벽처럼 고요한",
  보들: "보들보들 부드러운",
  아기: "아기처럼 작고 귀여운",
  씩씩한: "씩씩하고 당당한",
  달빛: "달빛처럼 은은한",
  소소한: "소소하고 다정한",
};

/**
 * 쓰면 안 되는 이름 목록.
 * 유명 상표·캐릭터·비속어·차별 표현·정치 선동 표현을 담는다.
 * 이 목록은 화면에 그대로 보여 주지 않는다(설계 §7.5).
 */
export const BLOCKED_NAMES: string[] = [
  // 유명 상표·기업
  "애플",
  "구글",
  "삼성",
  "기아",
  "네이버",
  "카카오",
  "쿠팡",
  "배달의민족",
  "스타벅스",
  "맥도날드",
  "코카콜라",
  "펩시",
  "나이키",
  "아디다스",
  "유니클로",
  "무인양품",
  "이케아",
  "샤넬",
  "구찌",
  "루이비통",
  "에르메스",
  "유튜브",
  "인스타그램",
  "페이스북",
  "틱톡",
  "트위터",
  "마이크로소프트",
  "아마존",
  "테슬라",
  "토요타",
  "혼다",
  "아우디",
  "벤츠",
  "포르쉐",
  "폭스바겐",
  "BMW",
  "오리온",
  "롯데",
  "농심",
  "신라면",
  "불닭",
  "비비고",
  "서울우유",
  "남양유업",
  "매일유업",
  "파리바게뜨",
  "뚜레쥬르",
  "배스킨라빈스",
  "하겐다즈",
  "던킨",
  "도미노피자",
  "피자헛",
  "서브웨이",
  "버거킹",
  "이마트",
  "홈플러스",
  "다이소",
  "무신사",
  "올리브영",
  "위챗",
  "탐블러",
  // 캐릭터·작품
  "디즈니",
  "미키마우스",
  "피카츄",
  "포켓몬",
  "마리오",
  "스폰지밥",
  "뽀로로",
  "헬로키티",
  "산리오",
  "짱구",
  "도라에몽",
  "원피스",
  "아톰",
  "슈퍼맨",
  "배트맨",
  "아이언맨",
  "스파이더맨",
  "해리포터",
  "호그와트",
  "어벤져스",
  "스타워즈",
  "레고",
  "겨울왕국",
  "엘사",
  "크레용신짱",
  "카카오프렌즈",
  "라이언",
  "어피치",
  "춘식이",
  "브라운",
  "코니",
  "리락쿠마",
  "스누피",
  "미니언즈",
  "미니언",
  "엘모",
  "짱구는못말려",
  // 비속어·욕설·차별 표현
  "씨발",
  "시발",
  "개새끼",
  "개색",
  "병신",
  "븅신",
  "좆",
  "존나",
  "좌빨",
  "수꼴",
  "틀딱",
  "급식충",
  "한남",
  "한녀",
  "김치녀",
  "메갈",
  "일베",
  "빨갱이",
  "홍어",
  "쪽바리",
  "짱깨",
  "흑형",
  "깜둥",
  "장애인",
  "정신병자",
  "미친놈",
  "미친년",
  "지랄",
  "꺼져",
  "엿먹",
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "nazi",
  "나치",
  "히틀러",
  "독재",
  "선동",
];

/** 차단 안내 문구 (목록 자체는 노출하지 않는다) — 한국어 원문 */
export const BLOCKED_NAME_HINT =
  "이미 사용 중인 브랜드·캐릭터 이름이거나 쓸 수 없는 표현이에요.";

// ── 현재 언어에 맞는 값을 읽는 동적 도우미 (도메인 코드가 사용) ────────────

/** 지금 언어에 맞는 분위기별 접미사 목록 */
export function toneSuffixes(tone: Tone): string[] {
  return isEnglish() ? TONE_SUFFIXES_EN[tone] : TONE_SUFFIXES[tone];
}

/** 지금 언어에 맞는 수식어 목록 */
export function modifiers(): string[] {
  return isEnglish() ? MODIFIERS_EN : MODIFIERS;
}

/** 지금 언어에 맞는 차단 목록 (한국어 목록은 isBlockedName에서 항상 함께 검사) */
export function blockedNames(): string[] {
  return isEnglish() ? BLOCKED_NAMES_EN : BLOCKED_NAMES;
}

/** 지금 언어에 맞는 차단 안내 문구 */
export function blockedNameHint(): string {
  return isEnglish() ? BLOCKED_NAME_HINT_EN : BLOCKED_NAME_HINT;
}

/** 지금 언어에 맞는 수식어 느낌 (없으면 undefined) */
export function modifierFeel(mod: string): string | undefined {
  return isEnglish() ? MODIFIER_FEEL_EN[mod] : MODIFIER_FEEL[mod];
}

/** 지금 언어에 맞는 접미사 느낌 (없으면 undefined) */
export function suffixFeel(suffix: string): string | undefined {
  return isEnglish() ? SUFFIX_FEEL_EN[suffix] : SUFFIX_FEEL[suffix];
}

/** 지금 언어에 맞는 분위기 표시 이름 */
export function toneLabel(tone: Tone): string {
  return isEnglish() ? TONE_LABELS_EN[tone] : TONE_LABELS_KO[tone];
}

/** 지금 언어에 맞는 분위기 설명 */
export function toneDescription(tone: Tone): string {
  return isEnglish() ? TONE_DESCRIPTIONS_EN[tone] : TONE_DESCRIPTIONS_KO[tone];
}

/** 한국어 원문 안전 후보 (키워드가 막혔거나 후보가 부족할 때) */
const SAFE_FALLBACK_NAMES_KO: Record<Tone, string[]> = {
  cute: ["몽글가게", "콩이네", "포근마켓"],
  clean: ["고운공방", "바른스튜디오", "단정마켓"],
  fun: ["신나는클럽", "엉뚱연구소", "즐거운랜드"],
  traditional: ["정다운당", "옛고을방", "한결재"],
};

/** 지금 언어에 맞는 안전 후보 (분위기별 3개) */
export function safeFallbackNames(tone: Tone): string[] {
  return isEnglish() ? SAFE_FALLBACK_NAMES_EN[tone] : SAFE_FALLBACK_NAMES_KO[tone];
}
