import type { Tone } from "../domain/types";

/**
 * 영어 모드에서 쓰는 내장 데이터 번역.
 * 한국어 데이터(팔레트·아이콘·폰트·템플릿·태그 등)의 id를 키로 영어 이름·느낌을 담는다.
 * 한국어 데이터 파일은 그대로 두고, 각 모듈이 이 표를 읽어 언어에 맞는 값을 보여 준다.
 */

export type EnPalette = { name: string; feel: string };
export type EnIcon = { name: string; keywords: string[] };
export type EnTemplate = { label: string; description: string };
export type EnPair = { name: string; feel: string };

export const EN: {
  palettes: Record<string, EnPalette>;
  icons: Record<string, EnIcon>;
  iconTags: Record<string, string>;
  fontPairs: Record<string, EnPair>;
  fontFamilies: Record<string, string>;
  templates: Record<string, EnTemplate>;
} = {
  palettes: {
    "butter-popcorn": {
      name: "Butter Popcorn",
      feel: "Toasty golden yellow with a warm, savory glow",
    },
    "cotton-sky": {
      name: "Cotton Candy Sky",
      feel: "Fluffy pastel pink like a soft spring sky",
    },
    "forest-workshop": {
      name: "Forest Workshop",
      feel: "Calm wood-grain greens with a handmade feel",
    },
    "moonlit-ink": {
      name: "Moonlit Ink",
      feel: "Quiet midnight navy lit by soft moonlight",
    },
    "peach-table": {
      name: "Peach Table",
      feel: "Sweet peach tones set a cozy dining table",
    },
    "sea-glass": {
      name: "Sea Glass",
      feel: "Clear, breezy ocean blues like polished glass",
    },
    "cream-library": {
      name: "Cream Library",
      feel: "Warm cream pages of an old wooden bookshelf",
    },
    "wildflower-market": {
      name: "Wildflower Market",
      feel: "Playful wildflower colors of a lively market",
    },
    "navy-studio": {
      name: "Navy Studio",
      feel: "Tidy, trustworthy navy for a professional studio",
    },
    "hanji-teahouse": {
      name: "Hanji Teahouse",
      feel: "Soft traditional paper tones of an old teahouse",
    },
    "lemon-festival": {
      name: "Lemon Festival",
      feel: "Zesty lemon yellow bursting with festival energy",
    },
    "night-sky-exhibit": {
      name: "Night Sky Exhibit",
      feel: "A starry night sky gallery in deep blue tones",
    },
    "basil-tomato": {
      name: "Basil Tomato",
      feel: "Fresh basil greens with a ripe tomato accent",
    },
    "lavender-dream": {
      name: "Lavender Dream",
      feel: "Gentle, hazy lavender purple for dreamy moods",
    },
    "cherry-soda": {
      name: "Cherry Soda",
      feel: "Bright, fizzy pink with a cheerful cherry pop",
    },
    "desert-afternoon": {
      name: "Desert Afternoon",
      feel: "Warm sand tones of a slow desert afternoon",
    },
    "moss-garden": {
      name: "Moss Garden",
      feel: "Quiet mossy greens of a cool shaded garden",
    },
    "night-study": {
      name: "Night Study",
      feel: "A late-night desk of deep ink and warm paper",
    },
    "yuzu-ade": {
      name: "Yuzu Ade",
      feel: "Refreshing citrus yellow like a cold yuzu drink",
    },
    "ink-calligraphy": {
      name: "Ink Calligraphy",
      feel: "Disciplined black ink with a bold brush accent",
    },
    "sky-workshop": {
      name: "Sky Workshop",
      feel: "Clear, cool sky blues for a bright workshop",
    },
    "peach-soda": {
      name: "Peach Soda",
      feel: "Soft, juicy peach orange with a fizzy lift",
    },
    "mint-choco": {
      name: "Mint Choco",
      feel: "Fresh mint green paired with rich chocolate",
    },
    "plum-post-office": {
      name: "Plum Post Office",
      feel: "Deep plum purple with a classic postal charm",
    },
  },
  icons: {
    popcorn: { name: "Popcorn", keywords: ["popcorn", "snack", "movie"] },
    cup: { name: "Cup", keywords: ["cup", "drink", "cafe", "coffee"] },
    bread: { name: "Bread", keywords: ["bread", "bakery", "toast"] },
    book: { name: "Book", keywords: ["book", "reading", "library", "study"] },
    pencil: { name: "Pencil", keywords: ["pencil", "writing", "stationery", "school"] },
    brush: { name: "Brush", keywords: ["brush", "painting", "art", "drawing"] },
    star: { name: "Star", keywords: ["star", "sparkle", "night", "space"] },
    heart: { name: "Heart", keywords: ["heart", "love", "feeling", "thanks"] },
    cloud: { name: "Cloud", keywords: ["cloud", "sky", "weather", "cozy"] },
    sun: { name: "Sun", keywords: ["sun", "sunshine", "morning", "summer"] },
    moon: { name: "Moon", keywords: ["moon", "night", "crescent", "moonlight"] },
    note: { name: "Music Note", keywords: ["note", "music", "song", "melody"] },
    leaf: { name: "Leaf", keywords: ["leaf", "green", "nature", "plant"] },
    flower: { name: "Flower", keywords: ["flower", "spring", "garden", "florist"] },
    tree: { name: "Tree", keywords: ["tree", "forest", "pine", "woods"] },
    fruit: { name: "Fruit", keywords: ["fruit", "apple", "farm", "orchard"] },
    robot: { name: "Robot", keywords: ["robot", "science", "coding", "machine"] },
    ball: { name: "Ball", keywords: ["ball", "sports", "soccer", "play"] },
    bike: { name: "Bicycle", keywords: ["bike", "cycling", "travel", "wheels"] },
    camera: { name: "Camera", keywords: ["camera", "photo", "shooting", "memory"] },
    lamp: { name: "Lamp", keywords: ["lamp", "light", "lighting", "stand"] },
    box: { name: "Box", keywords: ["box", "delivery", "packing", "gift"] },
    wave: { name: "Wave", keywords: ["wave", "sea", "ocean", "water"] },
    house: { name: "House", keywords: ["house", "shop", "town", "home"] },
    icecream: { name: "Ice Cream", keywords: ["ice cream", "dessert", "summer", "sweet"] },
    cake: { name: "Cake", keywords: ["cake", "birthday", "celebration", "bakery"] },
    cookie: { name: "Cookie", keywords: ["cookie", "snack", "baked", "sweet"] },
    soup: { name: "Soup", keywords: ["soup", "warm", "meal", "bowl"] },
    noodle: { name: "Noodles", keywords: ["noodle", "ramen", "snack bar", "bowl"] },
    tea: { name: "Tea", keywords: ["tea", "teahouse", "warm", "cup"] },
    candy: { name: "Candy", keywords: ["candy", "sweet", "snack", "treat"] },
    rain: { name: "Rain", keywords: ["rain", "raindrops", "weather", "monsoon"] },
    snow: { name: "Snow", keywords: ["snow", "snowflake", "winter", "weather"] },
    fire: { name: "Fire", keywords: ["fire", "flame", "camp", "warm"] },
    wind: { name: "Wind", keywords: ["wind", "breeze", "sky", "weather"] },
    mountain: { name: "Mountain", keywords: ["mountain", "hiking", "travel", "nature"] },
    sprout: { name: "Sprout", keywords: ["sprout", "plant", "growth", "garden"] },
    scissors: { name: "Scissors", keywords: ["scissors", "craft", "making", "stationery"] },
    ruler: { name: "Ruler", keywords: ["ruler", "measure", "math", "drawing"] },
    globe: { name: "Globe", keywords: ["globe", "world", "geography", "travel"] },
    puzzle: { name: "Puzzle", keywords: ["puzzle", "piece", "thinking", "problem"] },
    gamepad: { name: "Gamepad", keywords: ["gamepad", "game", "play", "arcade"] },
    film: { name: "Film", keywords: ["film", "movie", "cinema", "video"] },
    ticket: { name: "Ticket", keywords: ["ticket", "admission", "show", "invite"] },
    mic: { name: "Microphone", keywords: ["mic", "speech", "singing", "stage"] },
    gift: { name: "Gift", keywords: ["gift", "present", "ribbon", "box"] },
    bag: { name: "Shopping Bag", keywords: ["bag", "shopping", "basket", "packing"] },
    shirt: { name: "Shirt", keywords: ["shirt", "tshirt", "clothing", "fashion"] },
  },
  iconTags: {
    food: "Food",
    nature: "Nature",
    study: "Study",
    activity: "Activity",
    life: "Life",
  },
  fontPairs: {
    clean: { name: "Gowun Dodum", feel: "Neat and easy to read" },
    cute: { name: "Jua + Gowun Dodum", feel: "Rounded and adorable" },
    fun: { name: "Black Han Sans + Gowun Dodum", feel: "Bold and energetic" },
    traditional: { name: "Nanum Myeongjo", feel: "Serif calm and classic" },
    batang: { name: "Gowun Batang", feel: "Warm serif like a storybook" },
    dohyeon: { name: "Do Hyeon + Gowun Dodum", feel: "Big and powerful headline" },
  },
  fontFamilies: {
    "Gowun Dodum": "Neat, easy-to-read sans-serif. Works well for both body text and headings.",
    Jua: "Rounded and playful display font for headings.",
    "Black Han Sans": "Bold, energetic display font. Great for signs and poster titles.",
    "Nanum Myeongjo": "Calm, classic serif with a warm traditional feel.",
    "Gowun Batang": "Warm storybook serif. Pairs well with both titles and body text.",
    "Do Hyeon": "Big, strong display font. Great for banner and poster titles.",
  },
  templates: {
    sign: { label: "Sign", description: "Shop sign (wide 3:1, 1200×400)" },
    logo: { label: "Logo Card", description: "Logo card (square 1:1, 1080×1080)" },
    menu: { label: "Menu", description: "Menu board (A4 portrait)" },
    poster: { label: "Poster", description: "Event or exhibit poster (A4 portrait)" },
    guide: { label: "Brand Guide", description: "Brand guide card (A4 portrait)" },
    card: {
      label: "Business Card",
      description: "Business card (90×54mm, PNG 1800×1080, 8 per A4 sheet)",
    },
    story: { label: "SNS Story", description: "SNS story (portrait 9:16, 1080×1920)" },
    banner: { label: "Banner", description: "Banner (wide 4:1, 1600×400, PNG 3200×800)" },
  },
};

// ── 추천 키워드 태그 40개 (영문, 1~6자 영문·숫자) ──────────────────────────
/** 한국어 KEYWORD_TAGS와 같은 순서·뜻의 영어 태그 */
export const KEYWORD_TAGS_EN: readonly string[] = [
  "Pop",
  "Coffee",
  "Bread",
  "Art",
  "Star",
  "Cloud",
  "Forest",
  "Book",
  "Music",
  "Sport",
  "Robot",
  "Ocean",
  "Flower",
  "Pencil",
  "Camera",
  "Travel",
  "Outfit",
  "Toy",
  "Garden",
  "Moon",
  "Rain",
  "Snow",
  "Fire",
  "Wind",
  "Paper",
  "Tree",
  "Glass",
  "Lamp",
  "Fruit",
  "Soup",
  "Noodle",
  "Tea",
  "Photo",
  "Ball",
  "Stage",
  "Movie",
  "Game",
  "Craft",
  "Eco",
  "Town",
];

// ── 이름 생성기 영어 단어 은행 ────────────────────────────────────────────
export const TONE_LABELS_EN: Record<Tone, string> = {
  cute: "Cute",
  clean: "Clean",
  fun: "Playful",
  traditional: "Traditional",
};

export const TONE_DESCRIPTIONS_EN: Record<Tone, string> = {
  cute: "Round, soft and cuddly",
  clean: "Calm and easy to read",
  fun: "Bright and a little mischievous",
  traditional: "Warm, classic and timeless",
};

/** 분위기별 영어 접미사 (이름 끝에 붙는다, 모두 6자 이하) */
export const TONE_SUFFIXES_EN: Record<Tone, string[]> = {
  cute: ["pop", "bean", "bun", "mochi", "bunny", "puff", "bell", "paw"],
  clean: ["studio", "house", "room", "salon", "market", "class", "works"],
  fun: ["club", "lab", "land", "park", "party", "zone", "hub"],
  traditional: ["hall", "den", "craft", "garden", "manor", "tales", "hearth"],
};

/** 접미사가 주는 느낌 (영문) */
export const SUFFIX_FEEL_EN: Record<string, string> = {
  pop: "bouncy and fizzy",
  bean: "round and cute",
  bun: "soft and cozy",
  mochi: "chewy and sweet",
  bunny: "hoppy and lively",
  puff: "fluffy and light",
  bell: "small and bright",
  paw: "playful and cute",
  studio: "neat and professional",
  house: "warm and homey",
  room: "quiet and compact",
  salon: "sleek and polished",
  market: "lively and friendly",
  class: "smart and tidy",
  works: "crafted and reliable",
  club: "exciting and upbeat",
  lab: "curious and quirky",
  land: "joyful like a theme park",
  park: "bright and bustling",
  party: "festive and loud",
  zone: "bold and playful",
  hub: "buzzing with ideas",
  hall: "classic like an old shop",
  den: "quiet and snug",
  craft: "calm and handmade",
  garden: "peaceful and timeless",
  manor: "stately and classic",
  tales: "full of old stories",
  hearth: "warm like a fireplace",
};

/** 분위기와 무관한 영어 수식어 (모두 6자 이하) */
export const MODIFIERS_EN: string[] = [
  "Little",
  "Daily",
  "Bite",
  "Half",
  "Green",
  "Calm",
  "Happy",
  "Our",
  "Sunny",
  "Round",
  "Dawn",
  "Soft",
  "Baby",
  "Brave",
  "Moon",
  "Cozy",
];

export const MODIFIER_FEEL_EN: Record<string, string> = {
  Little: "small and modest",
  Daily: "made for every day",
  Bite: "just right for a quick bite",
  Half: "round like a half moon",
  Green: "fresh and leafy",
  Calm: "quiet and peaceful",
  Happy: "cheerful and lively",
  Our: "friendly and familiar",
  Sunny: "warm like sunshine",
  Round: "round and adorable",
  Dawn: "quiet like early morning",
  Soft: "gentle and tender",
  Baby: "tiny and sweet like a baby",
  Brave: "bold and confident",
  Moon: "soft like moonlight",
  Cozy: "warm and snug",
};

/** 차단 목록 (영문): 유명 상표·캐릭터·비속어·차별 표현. 소문자, 중복 없음 */
export const BLOCKED_NAMES_EN: string[] = [
  // 유명 상표·기업
  "apple",
  "google",
  "samsung",
  "hyundai",
  "kakao",
  "naver",
  "coupang",
  "starbucks",
  "mcdonalds",
  "cocacola",
  "pepsi",
  "nike",
  "adidas",
  "uniqlo",
  "ikea",
  "chanel",
  "gucci",
  "louisvuitton",
  "hermes",
  "youtube",
  "instagram",
  "facebook",
  "tiktok",
  "twitter",
  "snapchat",
  "whatsapp",
  "microsoft",
  "amazon",
  "tesla",
  "toyota",
  "honda",
  "porsche",
  "volkswagen",
  "bmw",
  "netflix",
  "spotify",
  "airbnb",
  "uber",
  "linkedin",
  "dunkin",
  "dominos",
  "pizzahut",
  "subway",
  "burgerking",
  "walmart",
  "nintendo",
  "sony",
  // 캐릭터·작품
  "disney",
  "mickeymouse",
  "mickey",
  "pikachu",
  "pokemon",
  "mario",
  "spongebob",
  "pororo",
  "hellokitty",
  "sanrio",
  "shinchan",
  "doraemon",
  "onepiece",
  "superman",
  "batman",
  "ironman",
  "spiderman",
  "harrypotter",
  "hogwarts",
  "avengers",
  "starwars",
  "lego",
  "barbie",
  "elsa",
  "kakaofriends",
  "apeach",
  "chunsik",
  "snoopy",
  "minions",
  "minion",
  "elmo",
  // 비속어·욕설·차별 표현
  "fuck",
  "fucking",
  "motherfucker",
  "shit",
  "bullshit",
  "bitch",
  "cunt",
  "asshole",
  "bastard",
  "dickhead",
  "wanker",
  "twat",
  "piss",
  "slut",
  "whore",
  "porn",
  "rape",
  "rapist",
  "nigger",
  "faggot",
  "retard",
  "nazi",
  "hitler",
];

export const BLOCKED_NAME_HINT_EN =
  "That name is an existing brand, character, or a word that can't be used.";

/** 영어 모드에서 모든 후보가 막혔을 때 쓰는 안전 후보 (2~12자) */
export const SAFE_FALLBACK_NAMES_EN: Record<Tone, string[]> = {
  cute: ["CuddleShop", "BeanBunny", "PuffMarket"],
  clean: ["NeatStudio", "TrueWorkshop", "CalmMarket"],
  fun: ["HappyClub", "QuirkyLab", "FunLand"],
  traditional: ["OldTownHall", "ClassicDen", "Heirloom"],
};

/** 슬로건 문구 템플릿 (영문). {name}, {k1}, {k2}를 바꿔 끼운다. 30자 이하로 고른다. */
export const SLOGAN_TEMPLATES_EN: Record<Tone, string[]> = {
  cute: [
    "{name}, a little treat",
    "{k2} and {name}, so sweet",
    "{name} feels like {k1}",
    "Fluffy {k1}, cozy {name}",
    "One bite of {name}",
  ],
  clean: [
    "{name}: honest {k2}",
    "The {k2} standard, {name}",
    "{k1} to {k2}, {name}",
    "Every day, {name}",
    "Simply {name}, {k2}",
  ],
  fun: [
    "{k2} plus {k1}, {name}!",
    "{name}, jump into {k2}!",
    "Come play at {name}!",
    "{k1} + {k2} = {name}",
    "{name} goes {k2}!",
  ],
  traditional: [
    "{name}, made with care",
    "Slow {k2}, {name}",
    "The timeless {k2}, {name}",
    "With heart, {name}",
    "{name} and {k1}, together",
  ],
};

/** 템플릿이 너무 길어 30자를 넘을 때 쓰는 짧은 대체 문구 (영문) */
export const SHORT_SLOGAN_TEMPLATES_EN: string[] = [
  "{name}, {k1} & {k2}",
  "{name} & {k2}",
  "{k1} at {name}",
];
