import type { SymbolId, SymbolTag } from "../domain/types";

/**
 * 브랜드 심볼 24종. 모두 자체 제작한 단순 도형·선 조합이다.
 * viewBox는 0 0 64 64, 선은 currentColor를 쓴다. 외부 URL·이미지·<use> 참조는 없다.
 * body 안의 요소는 부모 <g fill="none" stroke="currentColor" stroke-width="4.5"
 * stroke-linecap="round" stroke-linejoin="round"> 안에 들어간다.
 */
export type SymbolIcon = {
  id: SymbolId;
  name: string;
  tag: SymbolTag;
  keywords: string[];
  body: string;
};

export const ICON_STROKE_WIDTH = 4.5;
export const ICON_VIEWBOX = "0 0 64 64";

export const SYMBOL_TAG_LABELS: Record<SymbolTag, string> = {
  food: "음식",
  nature: "자연",
  study: "학용",
  activity: "활동",
  life: "생활",
};

export const SYMBOL_ICONS: SymbolIcon[] = [
  {
    id: "popcorn",
    name: "팝콘",
    tag: "food",
    keywords: ["팝콘", "간식", "영화"],
    body: `<path d="M20 28h24l-4 27H24z"/><path d="M19 28c-4-1-6-6-3-10 1-4 6-5 9-3 2-5 10-5 12 0 3-2 8-1 9 3 3 4 1 9-3 10z"/><path d="M28 36l-1.2 12M36 36l1.2 12"/>`,
  },
  {
    id: "cup",
    name: "컵",
    tag: "food",
    keywords: ["컵", "음료", "카페", "커피"],
    body: `<path d="M18 24h28l-3 30H21z"/><path d="M14 24h36"/><path d="M22 24l1.5-7h17l1.5 7"/><path d="M36 17l4-9"/><path d="M25 38h14"/>`,
  },
  {
    id: "bread",
    name: "빵",
    tag: "food",
    keywords: ["빵", "베이커리", "식빵"],
    body: `<path d="M10 34c0-11 9-18 22-18s22 7 22 18c0 4-3 7-7 7v8H17v-8c-4 0-7-3-7-7z"/><path d="M22 27l3 7M32 25l3 7M42 27l3 7"/>`,
  },
  {
    id: "book",
    name: "책",
    tag: "study",
    keywords: ["책", "독서", "도서관", "공부"],
    body: `<path d="M32 19c-5-4-12-5-18-3v29c6-2 13-1 18 3 5-4 12-5 18-3V16c-6-2-13-1-18 3z"/><path d="M32 19v29"/>`,
  },
  {
    id: "pencil",
    name: "연필",
    tag: "study",
    keywords: ["연필", "글쓰기", "문구", "학교"],
    body: `<path d="M14 50l3.5-11.5L41 15l8.5 8.5L26 47z"/><path d="M36 20l8.5 8.5"/><path d="M17.5 38.5l8.5 8.5"/>`,
  },
  {
    id: "brush",
    name: "붓",
    tag: "study",
    keywords: ["붓", "그림", "미술", "그리기"],
    body: `<path d="M50 8l6 6-20 20-6-6z"/><path d="M27 31l6 6-5 5-6-6z"/><path d="M22 36c-5 4-8 10-10 18 8-2 14-5 18-10z"/>`,
  },
  {
    id: "star",
    name: "별",
    tag: "nature",
    keywords: ["별", "반짝", "밤", "우주"],
    body: `<path d="M32 8l7.4 15 16.6 2.4-12 11.7 2.8 16.5L32 45.6 17.2 53.6l2.8-16.5-12-11.7L24.6 23z"/>`,
  },
  {
    id: "heart",
    name: "하트",
    tag: "life",
    keywords: ["하트", "사랑", "마음", "고마움"],
    body: `<path d="M32 54S10 40.5 10 24.5C10 16.5 16 11 23 11c4 0 7 2 9 5 2-3 5-5 9-5 7 0 13 5.5 13 13.5C54 40.5 32 54 32 54z"/>`,
  },
  {
    id: "cloud",
    name: "구름",
    tag: "nature",
    keywords: ["구름", "하늘", "날씨", "포근"],
    body: `<path d="M18 46h28a10 10 0 0 0 1-20 14 14 0 0 0-27-4 12 12 0 0 0-2 24z"/>`,
  },
  {
    id: "sun",
    name: "해",
    tag: "nature",
    keywords: ["해", "햇살", "아침", "여름"],
    body: `<circle cx="32" cy="32" r="11"/><path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.5 4.5M44.5 44.5L49 49M49 15l-4.5 4.5M19.5 44.5L15 49"/>`,
  },
  {
    id: "moon",
    name: "달",
    tag: "nature",
    keywords: ["달", "밤", "초승달", "달빛"],
    body: `<path d="M43 9a23 23 0 1 0 12 41 26 26 0 0 1-12-41z"/>`,
  },
  {
    id: "note",
    name: "음표",
    tag: "activity",
    keywords: ["음표", "음악", "노래", "연주"],
    body: `<circle cx="23" cy="46" r="7"/><circle cx="47" cy="40" r="7"/><path d="M30 46V14l24-6v32M30 22l24-6"/>`,
  },
  {
    id: "leaf",
    name: "잎",
    tag: "nature",
    keywords: ["잎", "나뭇잎", "초록", "자연"],
    body: `<path d="M12 52C12 28 28 12 52 12c0 24-16 40-40 40z"/><path d="M14 50L42 22"/>`,
  },
  {
    id: "flower",
    name: "꽃",
    tag: "nature",
    keywords: ["꽃", "봄", "정원", "꽃집"],
    body: `<circle cx="32" cy="17" r="8"/><circle cx="46" cy="27" r="8"/><circle cx="41" cy="44" r="8"/><circle cx="23" cy="44" r="8"/><circle cx="18" cy="27" r="8"/><circle cx="32" cy="33" r="5" fill="currentColor" stroke="none"/><path d="M32 50v8"/>`,
  },
  {
    id: "tree",
    name: "나무",
    tag: "nature",
    keywords: ["나무", "숲", "소나무", "숲속"],
    body: `<path d="M32 8L16 28h8L12 44h16v10h8V44h16l-12-16h8z"/>`,
  },
  {
    id: "fruit",
    name: "열매",
    tag: "food",
    keywords: ["열매", "사과", "과일", "농장"],
    body: `<path d="M32 22c-4-4-16-6-20 5-4 11 3 25 12 27 3 .6 5 0 8 0s5 .6 8 0c9-2 16-16 12-27-4-11-16-9-20-5z"/><path d="M32 22c0-6 2-11 7-15"/><path d="M40 12c4-3 9-3 11-1"/>`,
  },
  {
    id: "robot",
    name: "로봇",
    tag: "activity",
    keywords: ["로봇", "과학", "코딩", "기계"],
    body: `<rect x="14" y="18" width="36" height="30" rx="8"/><path d="M32 18v-7"/><circle cx="32" cy="8" r="2.5" fill="currentColor" stroke="none"/><rect x="6" y="27" width="8" height="11" rx="2.5"/><rect x="50" y="27" width="8" height="11" rx="2.5"/><circle cx="24" cy="32" r="2.5" fill="currentColor" stroke="none"/><circle cx="40" cy="32" r="2.5" fill="currentColor" stroke="none"/><path d="M26 41h12"/>`,
  },
  {
    id: "ball",
    name: "공",
    tag: "activity",
    keywords: ["공", "운동", "축구", "놀이"],
    body: `<circle cx="32" cy="32" r="22"/><path d="M10 32h44"/><path d="M32 10c-9 9-9 35 0 44M32 10c9 9 9 35 0 44"/>`,
  },
  {
    id: "bike",
    name: "자전거",
    tag: "activity",
    keywords: ["자전거", "운동", "여행", "바퀴"],
    body: `<circle cx="15" cy="42" r="10"/><circle cx="49" cy="42" r="10"/><path d="M15 42l10-19h13l11 19M25 23l6 19H15M38 23l11 19M38 23l4-8h7"/>`,
  },
  {
    id: "camera",
    name: "카메라",
    tag: "activity",
    keywords: ["카메라", "사진", "촬영", "기록"],
    body: `<rect x="8" y="20" width="48" height="32" rx="7"/><circle cx="32" cy="36" r="9"/><path d="M22 20l4-7h12l4 7"/><circle cx="47" cy="27" r="2" fill="currentColor" stroke="none"/>`,
  },
  {
    id: "lamp",
    name: "전등",
    tag: "life",
    keywords: ["전등", "조명", "빛", "스탠드"],
    body: `<path d="M22 10h20l8 20H14z"/><path d="M32 30v22"/><path d="M20 54h24"/>`,
  },
  {
    id: "box",
    name: "상자",
    tag: "life",
    keywords: ["상자", "택배", "포장", "선물"],
    body: `<path d="M10 22l22-10 22 10v22L32 54 10 44z"/><path d="M10 22l22 10 22-10M32 32v22"/>`,
  },
  {
    id: "wave",
    name: "물결",
    tag: "nature",
    keywords: ["물결", "바다", "파도", "물"],
    body: `<path d="M8 20c5-6 11-6 16 0s11 6 16 0 11-6 16 0"/><path d="M8 34c5-6 11-6 16 0s11 6 16 0 11-6 16 0"/><path d="M8 48c5-6 11-6 16 0s11 6 16 0 11-6 16 0"/>`,
  },
  {
    id: "house",
    name: "집",
    tag: "life",
    keywords: ["집", "가게", "마을", "집들이"],
    body: `<path d="M8 30L32 10l24 20"/><path d="M14 27v26h36V27"/><path d="M27 53V38h10v16"/>`,
  },
];

export const SYMBOL_IDS: SymbolId[] = SYMBOL_ICONS.map((i) => i.id);

export function getSymbolIcon(id: string): SymbolIcon | undefined {
  return SYMBOL_ICONS.find((icon) => icon.id === id);
}

/** 검색어(이름·키워드·태그)와 태그 필터로 아이콘 고르기 */
export function filterSymbolIcons(query: string, tag: SymbolTag | "all"): SymbolIcon[] {
  const q = query.trim().toLowerCase();
  return SYMBOL_ICONS.filter((icon) => {
    if (tag !== "all" && icon.tag !== tag) return false;
    if (!q) return true;
    const haystack = [icon.name, ...icon.keywords, icon.id].join(" ").toLowerCase();
    return haystack.includes(q);
  });
}
