import type { FontPairId } from "../domain/types";

export type FontFamilyId = "Gowun Dodum" | "Jua" | "Black Han Sans" | "Nanum Myeongjo";

export type FontFamily = {
  id: FontFamilyId;
  /** public/fonts/ 아래의 woff2 파일 경로 (BASE_URL 기준 상대 경로) */
  file: string;
  /** 라이선스 화면·가이드에 보여 줄 설명 */
  description: string;
  license: "OFL-1.1";
  copyright: string;
  source: string;
  /** 실측 woff2 용량(바이트). 구현 계획 D3 판단 근거로 기록한다. */
  bytes: number;
};

export type FontPair = {
  id: FontPairId;
  name: string;
  feel: string;
  titleFamily: FontFamilyId;
  bodyFamily: FontFamilyId;
};

export const FONT_FAMILIES: Record<FontFamilyId, FontFamily> = {
  "Gowun Dodum": {
    id: "Gowun Dodum",
    file: "fonts/GowunDodum/GowunDodum-Regular.woff2",
    description: "단정하고 읽기 편한 고딕체. 본문과 제목 모두에 잘 어울려요.",
    license: "OFL-1.1",
    copyright: "Copyright 2021 The Gowun Dodum Project Authors (https://github.com/yangheeryu/Gowun-Dodum)",
    source: "https://github.com/google/fonts/tree/main/ofl/gowundodum",
    bytes: 445816,
  },
  Jua: {
    id: "Jua",
    file: "fonts/Jua/Jua-Regular.woff2",
    description: "동글동글하고 귀여운 제목체.",
    license: "OFL-1.1",
    copyright: "Copyright 2018 The Jua Project Authors",
    source: "https://github.com/google/fonts/tree/main/ofl/jua",
    bytes: 368788,
  },
  "Black Han Sans": {
    id: "Black Han Sans",
    file: "fonts/BlackHanSans/BlackHanSans-Regular.woff2",
    description: "굵고 활기찬 제목체. 간판·포스터 제목에 잘 어울려요.",
    license: "OFL-1.1",
    copyright: "Copyright 2015 The Black Han Sans Project Authors (https://github.com/zesstype/Black-Han-Sans)",
    source: "https://github.com/google/fonts/tree/main/ofl/blackhansans",
    bytes: 190352,
  },
  "Nanum Myeongjo": {
    id: "Nanum Myeongjo",
    file: "fonts/NanumMyeongjo/NanumMyeongjo-Regular.woff2",
    description: "차분하고 정겨운 명조체.",
    license: "OFL-1.1",
    copyright: "Copyright (c) 2010, NHN Corporation (http://www.nhncorp.com)",
    source: "https://github.com/google/fonts/tree/main/ofl/nanummyeongjo",
    bytes: 536772,
  },
};

export const FONT_PAIRS: FontPair[] = [
  {
    id: "clean",
    name: "고운돋움",
    feel: "단정하고 읽기 편함",
    titleFamily: "Gowun Dodum",
    bodyFamily: "Gowun Dodum",
  },
  {
    id: "cute",
    name: "주아 + 고운돋움",
    feel: "동글동글 귀여움",
    titleFamily: "Jua",
    bodyFamily: "Gowun Dodum",
  },
  {
    id: "fun",
    name: "검은고딕 + 고운돋움",
    feel: "굵고 활기참",
    titleFamily: "Black Han Sans",
    bodyFamily: "Gowun Dodum",
  },
  {
    id: "traditional",
    name: "나눔명조",
    feel: "명조·차분함",
    titleFamily: "Nanum Myeongjo",
    bodyFamily: "Nanum Myeongjo",
  },
];

export const FONT_PAIR_IDS: FontPairId[] = FONT_PAIRS.map((p) => p.id);

export function getFontPair(id: FontPairId): FontPair {
  return FONT_PAIRS.find((p) => p.id === id) ?? FONT_PAIRS[0];
}

/** 폰트 페어의 제목·본문에 필요한 글꼴 가족(중복 제거) */
export function familiesForPair(id: FontPairId): FontFamilyId[] {
  const pair = getFontPair(id);
  return [...new Set([pair.titleFamily, pair.bodyFamily])];
}
