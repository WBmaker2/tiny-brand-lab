import { isEnglish } from "../i18n/lang";
import { KEYWORD_TAGS_EN } from "./en";

/** 추천 키워드 태그 40개 (한국어) */
export const KEYWORD_TAGS = [
  "팝콘",
  "커피",
  "빵",
  "그림",
  "별",
  "구름",
  "숲",
  "책",
  "음악",
  "운동",
  "로봇",
  "바다",
  "꽃",
  "연필",
  "카메라",
  "여행",
  "옷",
  "장난감",
  "정원",
  "달",
  "비",
  "눈",
  "불",
  "바람",
  "종이",
  "나무",
  "유리",
  "전등",
  "열매",
  "수프",
  "국수",
  "차",
  "사진",
  "공",
  "연극",
  "영화",
  "게임",
  "공예",
  "환경",
  "마을",
] as const;

export type KeywordTag = (typeof KEYWORD_TAGS)[number];

/** 지금 언어에 맞는 추천 키워드 태그 40개 (영어 모드에서는 1~6자 영문·숫자) */
export function getKeywordTags(): readonly string[] {
  return isEnglish() ? KEYWORD_TAGS_EN : KEYWORD_TAGS;
}
