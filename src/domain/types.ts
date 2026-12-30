/** 브랜드 간판 연구소 공통 타입 */

export type Tone = "cute" | "clean" | "fun" | "traditional";
export type FontPairId = Tone;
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
  | "house";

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
export type TemplateId = "sign" | "logo" | "menu" | "poster" | "guide";

export type MenuItem = {
  id: string;
  name: string;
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
};

export type SymbolChoice = {
  id: SymbolId | "none";
  size: SymbolSize;
  badge: SymbolBadge;
  colorToken: SymbolColorToken;
};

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
  // 템플릿 배치 변형
  signAlign: "left" | "center";
  logoMode: "full" | "symbolOnly";
  logoTransparent: boolean;
  logoPngSize: "1080" | "2048";
  menuLayout: "classic" | "cards";
  posterLayout: "center" | "split";
};

export type Settings = {
  fontSize: "md" | "lg";
  reducedMotion: boolean;
  contrastWarnings: boolean;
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
