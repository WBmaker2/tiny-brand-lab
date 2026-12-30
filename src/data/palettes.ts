import type { Palette } from "../domain/types";

/**
 * 팔레트 프리셋 12종.
 * `솜사탕 하늘`은 accent/background, `레몬 축제`는 text/background 대비가 일부러 낮다.
 * 대비 경고와 `고치기` 기능을 수업에서 경험해 보게 하기 위해서다(설계 §4.5).
 */
export const PALETTES: Palette[] = [
  {
    id: "butter-popcorn",
    name: "버터 팝콘",
    feel: "노릇하고 고소한 노란빛",
    tokens: {
      primary: "#f4a261",
      secondary: "#e76f51",
      accent: "#2a7f74",
      background: "#fff6e0",
      text: "#3a2a1a",
    },
    useCases: ["foodCafe", "classShop"],
    tones: ["cute", "fun"],
  },
  {
    id: "cotton-sky",
    name: "솜사탕 하늘",
    feel: "몽글몽글 분홍 하늘",
    tokens: {
      primary: "#f7b7d2",
      secondary: "#b8d8f7",
      accent: "#f48fb1",
      background: "#fff4fa",
      text: "#4a3b5c",
    },
    useCases: ["classShop", "clubExhibit"],
    tones: ["cute"],
  },
  {
    id: "forest-workshop",
    name: "숲속 공방",
    feel: "나무결처럼 차분한 초록",
    tokens: {
      primary: "#2f6b4f",
      secondary: "#a3c9a8",
      accent: "#b7791f",
      background: "#f4f1e6",
      text: "#23352b",
    },
    useCases: ["clubExhibit", "classShop"],
    tones: ["clean", "traditional"],
  },
  {
    id: "moonlit-ink",
    name: "달빛 먹색",
    feel: "밤하늘처럼 고요한 남색",
    tokens: {
      primary: "#4a4e69",
      secondary: "#8d99ae",
      accent: "#f4d35e",
      background: "#1f2233",
      text: "#f1f3f8",
    },
    useCases: ["clubExhibit", "service"],
    tones: ["clean", "traditional"],
  },
  {
    id: "peach-table",
    name: "복숭아 식탁",
    feel: "복숭아처럼 달콤한 식탁",
    tokens: {
      primary: "#ff8a65",
      secondary: "#ffccbc",
      accent: "#6d4c41",
      background: "#fff3ec",
      text: "#4e342e",
    },
    useCases: ["foodCafe", "classShop"],
    tones: ["cute", "fun"],
  },
  {
    id: "sea-glass",
    name: "바다 유리",
    feel: "유리처럼 맑은 바다빛",
    tokens: {
      primary: "#1c7c9c",
      secondary: "#7fc8d8",
      accent: "#b7791f",
      background: "#f0fafc",
      text: "#10394a",
    },
    useCases: ["service", "clubExhibit"],
    tones: ["clean", "fun"],
  },
  {
    id: "cream-library",
    name: "크림 도서관",
    feel: "오래된 책장 같은 크림색",
    tokens: {
      primary: "#7a5c3e",
      secondary: "#c8b6a6",
      accent: "#a63d40",
      background: "#fbf6ee",
      text: "#3b2f2f",
    },
    useCases: ["clubExhibit", "service"],
    tones: ["clean", "traditional"],
  },
  {
    id: "wildflower-market",
    name: "들꽃 시장",
    feel: "들꽃처럼 알록달록한 시장",
    tokens: {
      primary: "#b5476b",
      secondary: "#f2c57c",
      accent: "#2f7d5b",
      background: "#fff7ef",
      text: "#3d2b33",
    },
    useCases: ["classShop", "clubExhibit"],
    tones: ["cute", "fun"],
  },
  {
    id: "navy-studio",
    name: "네이비 스튜디오",
    feel: "단정하고 믿음직한 네이비",
    tokens: {
      primary: "#1b2a4a",
      secondary: "#3e5c8a",
      accent: "#b45309",
      background: "#f5f7fb",
      text: "#16213a",
    },
    useCases: ["service", "clubExhibit"],
    tones: ["clean"],
  },
  {
    id: "hanji-teahouse",
    name: "한지 다방",
    feel: "한지처럼 포근한 옛 다방",
    tokens: {
      primary: "#8c6239",
      secondary: "#d8c3a5",
      accent: "#7a3e2f",
      background: "#f7f0e3",
      text: "#3a2e25",
    },
    useCases: ["foodCafe", "clubExhibit"],
    tones: ["traditional"],
  },
  {
    id: "lemon-festival",
    name: "레몬 축제",
    feel: "레몬처럼 톡 쏘는 축제",
    tokens: {
      primary: "#ffd23f",
      secondary: "#ff9f1c",
      accent: "#1b7f73",
      background: "#fffbe0",
      text: "#f2d64b",
    },
    useCases: ["classShop", "foodCafe"],
    tones: ["fun", "cute"],
  },
  {
    id: "night-sky-exhibit",
    name: "밤하늘 전시",
    feel: "별을 세는 밤하늘 전시",
    tokens: {
      primary: "#2e3192",
      secondary: "#7b8cde",
      accent: "#b45309",
      background: "#f4f5ff",
      text: "#1b1f4b",
    },
    useCases: ["clubExhibit", "service"],
    tones: ["clean", "traditional"],
  },
];

export const PALETTE_TOKEN_LABELS = {
  primary: "대표색",
  secondary: "보조색",
  accent: "포인트색",
  background: "배경색",
  text: "글자색",
} as const;

export const PALETTE_TOKEN_ORDER = [
  "primary",
  "secondary",
  "accent",
  "background",
  "text",
] as const;
