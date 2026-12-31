/** 브랜드 간판 연구소 공통 타입 */

export type Tone = "cute" | "clean" | "fun" | "traditional";
/** 폰트 페어 6종: 분위기 4종 + 고운바탕(batang)·도현(dohyeon) */
export type FontPairId = Tone | "batang" | "dohyeon";
export type UseCase = "classShop" | "foodCafe" | "clubExhibit" | "service" | "other";

export type SymbolId =
  | "popcorn"
  | "cup"
  | "bread"
  | "book"
  | "pencil"
  | "brush"
  | "star"
  | "heart"
  | "cloud"
  | "sun"
  | "moon"
  | "note"
  | "leaf"
  | "flower"
  | "tree"
  | "fruit"
  | "robot"
  | "ball"
  | "bike"
  | "camera"
  | "lamp"
  | "box"
  | "wave"
  | "house"
  | "icecream"
  | "cake"
  | "cookie"
  | "soup"
  | "noodle"
  | "tea"
  | "candy"
  | "rain"
  | "snow"
  | "fire"
  | "wind"
  | "mountain"
  | "sprout"
  | "scissors"
  | "ruler"
  | "globe"
  | "puzzle"
  | "gamepad"
  | "film"
  | "ticket"
  | "mic"
  | "gift"
  | "bag"
  | "shirt";

export type SymbolTag = "food" | "nature" | "study" | "activity" | "life";
export type SymbolSize = "sm" | "md" | "lg";
export type SymbolBadge = "none" | "circle" | "rounded" | "drop";
export type SymbolColorToken = "accent" | "background" | "text" | "primary";

export type PaletteTokenName = "primary" | "secondary" | "accent" | "background" | "text";

export type PaletteTokens = Record<PaletteTokenName, string>;

export type Palette = {
  id: string;
  name: string;
  feel: string;
  tokens: PaletteTokens;
  useCases: UseCase[];
  tones: Tone[];
};

export type PatternId = "solid" | "dots" | "stripes";
export type LayoutId = "horizontal" | "stacked" | "wordmarkOnly";
export type TemplateId =
  | "sign"
  | "logo"
  | "menu"
  | "poster"
  | "guide"
  | "card"
  | "story"
  | "banner";

export type MenuLayoutId = "classic" | "cards" | "feature";

export type MenuItem = {
  id: string;
  name: string;
  /** 메뉴 분류 (선택, ≤10자). 이어지는 항목이 같은 분류면 머리글을 한 번만 보여 준다 */
  category: string;
  price: string;
  description: string;
  badge: "" | "추천" | "인기";
};

export type PosterFields = {
  eventTitle: string;
  intro: string;
  date: string;
  time: string;
  place: string;
  /** QR 코드로 만들 링크 (http/https, 선택) */
  link: string;
  /** 프로그램·시간표 (줄바꿈 포함, 선택) */
  schedule: string;
};

/** 브랜드 기획서: 선택 이유 기록 (각 ≤80자) */
export type StoryFields = {
  nameReason: string;
  lookReason: string;
  remember: string;
};

/** 명함 연락처 두 줄 (각 ≤30자) */
export type CardFields = {
  line1: string;
  line2: string;
};

export type SymbolChoice = {
  id: SymbolId | "none";
  size: SymbolSize;
  badge: SymbolBadge;
  colorToken: SymbolColorToken;
};

export type Language = "ko" | "en";

export type BrandProject = {
  id: string;
  createdAt: number;
  updatedAt: number;
  stage: "setup" | "names" | "kit";
  // 1단계
  useCase: UseCase;
  keywords: [string, string];
  tone: Tone;
  variant: number;
  // 2단계
  name: string;
  nameSource: "generated" | "custom";
  slogan: string;
  paletteId: string | null;
  customPalette: PaletteTokens;
  fontPair: FontPairId;
  symbol: SymbolChoice;
  layout: LayoutId;
  backgroundPattern: PatternId;
  contrastAcknowledged: boolean;
  // 템플릿
  activeTemplate: TemplateId;
  menuItems: MenuItem[];
  menuNote: string;
  poster: PosterFields;
  story: StoryFields;
  cardInfo: CardFields;
  // 템플릿 배치 변형
  signAlign: "left" | "center";
  logoMode: "full" | "symbolOnly";
  logoTransparent: boolean;
  logoPngSize: "1080" | "2048";
  menuLayout: MenuLayoutId;
  posterLayout: "center" | "split";
};

export type Settings = {
  fontSize: "md" | "lg";
  reducedMotion: boolean;
  contrastWarnings: boolean;
  language: Language;
};

export type BrandDraft = {
  useCase: UseCase;
  keywords: [string, string];
  tone: Tone;
  variant: number;
};

export type NamePattern =
  | "kw1+suffix"
  | "mod+kw2"
  | "kw1+kw2"
  | "kw2+kw1"
  | "mod+kw1"
  | "mod+kw1+suffix";

export type NameCandidate = {
  id: string;
  name: string;
  feel: string;
  pattern: NamePattern;
  reason: string;
  soundHint?: string;
};
