import { loadFontPair } from "../app/fonts";
import type { AppContext } from "../app/router";
import { FONT_PAIRS } from "../data/fonts";
import { LAYOUT_LABELS, LAYOUTS, PATTERN_LABELS, PATTERNS } from "../domain/brand";
import { contrastRatio, formatRatio } from "../domain/contrast";
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type History,
} from "../domain/history";
import { generateNames, MAX_VARIANT, validateCustomName } from "../domain/naming";
import {
  effectiveTokens,
  paletteWarnings,
  type PaletteContrastIssue,
} from "../domain/palette";
import { suggestSlogans } from "../domain/slogans";
import {
  checkExport,
  getTemplate,
  isValidPosterLink,
  MENU_MIN_ITEMS,
  posterEmptyFields,
  TEMPLATE_IDS,
  TEMPLATES,
  type ExportCheck,
  type ExportKind,
} from "../domain/templates";
import {
  CARD_LINE_MAX,
  josa,
  normalizeWhitespace,
  SLOGAN_MAX,
  sliceChars,
  STORY_MAX,
} from "../domain/text";
import type {
  BrandProject,
  FontPairId,
  LayoutId,
  PatternId,
  Settings,
  StoryFields,
  TemplateId,
} from "../domain/types";
import { exportTemplatePng, pngPixelRatioFor } from "../export/png";
import { printTemplate, resetPrintArea } from "../export/print";
import { exportProjectJson } from "../export/project-json";
import { printBrandWorksheet } from "../export/worksheet-print";
import { L } from "../i18n/lang";
import { createScaledPreview, type TemplateRenderResult } from "../render";
import { previewSummary, titleFontStack } from "../render/brand-mark";
import { contrastStatus, createContrastBanner } from "./contrast-banner";
import { filterNameChars, h, isTypingTarget, replaceChildren, setChecked } from "./dom";
import { createTextField, type TextFieldHandle } from "./fields";
import { createHeader } from "./header";
import type { KitControlContext } from "./kit-context";
import { createMenuEditor } from "./menu-editor";
import { alertDialog, confirmDialog, openModal } from "./modal";
import { createPalettePicker } from "./palette-picker";
import { createPosterEditor } from "./poster-editor";
import { createSegmented } from "./segmented";
import { openSettingsDialog } from "./settings";
import { createSymbolPicker } from "./symbol-picker";
import { showToast } from "./toast";

const TEMPLATE_TIPS: Record<TemplateId, [string, string]> = {
  sign: [
    "가게 앞에 붙이는 가로 간판(1200×400)이에요. PNG는 2배(2400×800)로 저장돼요.",
    "A horizontal shop sign (1200×400). PNG is saved at 2× (2400×800).",
  ],
  logo: [
    "정사각형 로고 카드(1080×1080)예요. 배경을 투명하게 해 PNG로 저장할 수 있어요.",
    "A square logo card (1080×1080). You can save it as a PNG with a transparent background.",
  ],
  menu: [
    "A4 세로 메뉴판이에요. 메뉴 3~8개를 넣고 인쇄(PDF)로 저장해요.",
    "An A4 portrait menu. Add 3–8 items and save it by printing (PDF).",
  ],
  poster: [
    "A4 세로 포스터예요. 행사 제목만 꼭 넣으면 나머지는 비워도 돼요.",
    "An A4 portrait poster. Only the event title is required; the rest can be left empty.",
  ],
  guide: [
    "A4 세로 브랜드 가이드 카드예요. 인쇄(PDF)로만 저장해요.",
    "An A4 portrait brand guide card. Saved only by printing (PDF).",
  ],
  card: [
    "90×54mm 명함이에요. PNG(1800×1080)와 A4 한 장에 8장 배열 인쇄를 지원해요.",
    "A 90×54mm business card. Saves as PNG (1800×1080) or prints 8 per A4 page.",
  ],
  story: [
    "SNS 스토리용 세로 1080×1920이에요. 포스터에 적은 행사 정보·프로그램·QR을 그대로 써요.",
    "A vertical 1080×1920 image for SNS stories. It reuses the event info, schedule, and QR from the poster.",
  ],
  banner: [
    "가게 앞에 크게 거는 가로 현수막(1600×400)이에요. PNG는 2배(3200×800)로 저장돼요.",
    "A wide shop banner (1600×400). PNG is saved at 2× (3200×800).",
  ],
};

const TEMPLATE_TAB_ICONS: Record<TemplateId, string> = {
  sign: "▭",
  logo: "◉",
  menu: "☰",
  poster: "✦",
  guide: "▤",
  card: "▣",
  story: "▯",
  banner: "▬",
};

function saveStatusText(state: "idle" | "pending" | "saved" | "error"): string {
  switch (state) {
    case "pending":
      return L("저장 중…", "Saving…");
    case "error":
      return L("저장 실패 — 저장 공간을 확인해 주세요", "Save failed — check your storage space");
    case "saved":
      return L("저장됨 ✓", "Saved ✓");
    default:
      return "";
  }
}

export function mountKit(root: HTMLElement, ctx: AppContext, projectId: string): () => void {
  const { store } = ctx;
  const initial = store.getState().projects.find((item) => item.id === projectId);
  if (!initial) {
    ctx.replaceNavigate("/home");
    return () => undefined;
  }
  store.setCurrentId(projectId);

  let project: BrandProject = initial;
  let lastSettings: Settings = store.getState().settings;
  let lastSaveState = store.getState().saveState;
  let exporting = false;
  let exportingKind: ExportKind | null = null;
  let previewScheduled = false;
  let previewRaf = 0;
  let cleanupDone = false;

  const announceEl = h("p", {
    class: "sr-only",
    attrs: { "aria-live": "polite", "aria-atomic": "true", "data-testid": "kit-live" },
  });
  const announce = (message: string) => {
    if (cleanupDone) return;
    announceEl.textContent = "";
    window.requestAnimationFrame(() => {
      announceEl.textContent = message;
    });
  };

  // ── 헤더 ────────────────────────────────────────────────
  let history: History<BrandProject> = createHistory<BrandProject>(25);
  const undoBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("↶ 되돌리기", "↶ Undo"),
    attrs: { title: L("되돌리기 (Ctrl/⌘+Z)", "Undo (Ctrl/⌘+Z)"), "data-testid": "undo-button", disabled: true },
    on: { click: () => doUndo() },
  });
  const redoBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("↷ 다시 실행", "↷ Redo"),
    attrs: { title: L("다시 실행 (Shift+Ctrl/⌘+Z)", "Redo (Shift+Ctrl/⌘+Z)"), "data-testid": "redo-button", disabled: true },
    on: { click: () => doRedo() },
  });
  function syncHistoryButtons(): void {
    undoBtn.disabled = !canUndo(history);
    redoBtn.disabled = !canRedo(history);
  }
  function cloneSnapshot(source: BrandProject): BrandProject {
    return JSON.parse(JSON.stringify(source)) as BrandProject;
  }
  function doUndo(): void {
    const current = controlCtx.getProject();
    const step = undoHistory(history, cloneSnapshot(current));
    if (!step) return;
    history = step.history;
    const restored = store.restoreProject(projectId, step.snapshot);
    if (restored) announce(L("방금 한 편집을 되돌렸어요.", "Undid your last edit."));
    syncHistoryButtons();
  }
  function doRedo(): void {
    const current = controlCtx.getProject();
    const step = redoHistory(history, cloneSnapshot(current));
    if (!step) return;
    history = step.history;
    const restored = store.restoreProject(projectId, step.snapshot);
    if (restored) announce(L("되돌린 편집을 다시 실행했어요.", "Redid the edit."));
    syncHistoryButtons();
  }
  const onHistoryKeydown = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    // 텍스트 입력 중에는 브라우저 기본 실행 취소를 살린다
    if (isTypingTarget(event.target)) return;
    if (key === "y" || (key === "z" && event.shiftKey)) {
      event.preventDefault();
      doRedo();
    } else if (key === "z") {
      event.preventDefault();
      doUndo();
    }
  };
  window.addEventListener("keydown", onHistoryKeydown);

  const saveStatusEl = h("span", {
    class: "save-status",
    attrs: { role: "status", "aria-live": "polite", "data-testid": "save-status" },
  });
  const settingsBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("설정", "Settings"),
    attrs: { "aria-label": L("설정 열기", "Open settings") },
    on: { click: () => openSettingsDialog(store) },
  });
  const header = createHeader({
    backHref: "#/home",
    backLabel: L("홈", "Home"),
    eyebrow: L("브랜드 키트", "Brand kit"),
    title: project.name || L("이름 없는 브랜드", "Untitled brand"),
    actions: [undoBtn, redoBtn, saveStatusEl, settingsBtn],
    actionsLabel: L("편집 이력·저장 상태·설정", "Edit history, save status, and settings"),
  });

  // ── 왼쪽: 템플릿 탭 ─────────────────────────────────────
  const tabButtons = new Map<TemplateId, HTMLButtonElement>();
  const tablist = h("div", {
    class: "template-tabs",
    attrs: { role: "tablist", "aria-label": L("템플릿", "Templates"), "aria-orientation": "vertical" },
  });
  for (const id of TEMPLATE_IDS) {
    const meta = TEMPLATES[id];
    const button = h(
      "button",
      {
        type: "button",
        class: "template-tab",
        id: `tab-${id}`,
        attrs: {
          role: "tab",
          "aria-selected": "false",
          "aria-controls": "preview-panel",
          tabindex: "-1",
          "data-template": id,
        },
        on: { click: () => selectTemplate(id) },
      },
      h("span", { class: "template-tab__icon", text: TEMPLATE_TAB_ICONS[id], attrs: { "aria-hidden": "true" } }),
      h(
        "span",
        { class: "template-tab__text" },
        h("span", { class: "template-tab__label", text: meta.label }),
        h("span", { class: "template-tab__ratio", text: meta.ratioLabel }),
      ),
    );
    tabButtons.set(id, button);
    tablist.appendChild(button);
  }
  tablist.addEventListener("keydown", (event) => {
    const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    const current = project.activeTemplate;
    let index = TEMPLATE_IDS.indexOf(current);
    if (event.key === "ArrowDown" || event.key === "ArrowRight") index = (index + 1) % TEMPLATE_IDS.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") index = (index - 1 + TEMPLATE_IDS.length) % TEMPLATE_IDS.length;
    else if (event.key === "Home") index = 0;
    else if (event.key === "End") index = TEMPLATE_IDS.length - 1;
    event.preventDefault();
    const nextId = TEMPLATE_IDS[index];
    selectTemplate(nextId);
    tabButtons.get(nextId)?.focus();
  });
  const templateTip = h("p", { class: "template-tip" });
  const rail = h(
    "aside",
    { class: "kit-rail", attrs: { "aria-label": L("템플릿 고르기", "Choose a template") } },
    h("h2", { class: "kit-rail__title", text: L("템플릿", "Templates") }),
    tablist,
    templateTip,
  );

  // ── 가운데: 미리보기 ────────────────────────────────────
  const contrastBadge = h("span", { class: "contrast-badge", attrs: { "data-testid": "contrast-badge" } });
  const pngBtn = h("button", {
    type: "button",
    class: "btn btn--primary btn--sm",
    text: L("PNG 저장", "Save PNG"),
    attrs: { "data-testid": "export-png" },
    on: { click: () => void runExport("png") },
  });
  const printBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("인쇄", "Print"),
    attrs: { "data-testid": "export-print" },
    on: { click: () => void runExport("print") },
  });
  const previewToolbar = h(
    "div",
    { class: "preview-toolbar" },
    contrastBadge,
    h("div", { class: "preview-toolbar__actions" }, pngBtn, printBtn),
  );

  // 미리보기 보기 방식(흑백·색각) + 크게 보기
  type PreviewViewMode = "color" | "grayscale" | "protanopia" | "deuteranopia" | "tritanopia";
  let viewMode: PreviewViewMode = "color";
  const VIEW_MODE_LABELS: Array<[PreviewViewMode, string]> = [
    ["color", L("컬러", "Color")],
    ["grayscale", L("흑백", "Grayscale")],
    ["protanopia", L("적색약", "Protanopia")],
    ["deuteranopia", L("녹색약", "Deuteranopia")],
    ["tritanopia", L("청색약", "Tritanopia")],
  ];
  const viewSelect = h(
    "select",
    { class: "input input--compact", id: "preview-view-mode", attrs: { "data-testid": "view-mode" } },
    VIEW_MODE_LABELS.map(([value, label]) => h("option", { value, text: label })),
  );
  viewSelect.addEventListener("change", () => {
    viewMode = viewSelect.value as PreviewViewMode;
    applyViewMode();
  });
  const bigViewBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("크게 보기", "Enlarge"),
    attrs: { "data-testid": "big-preview" },
    on: { click: () => openBigPreview() },
  });
  const previewSubbar = h(
    "div",
    { class: "preview-subbar" },
    h(
      "div",
      { class: "preview-subbar__view" },
      h("label", { class: "kit-field__label", for: "preview-view-mode", text: L("보기 방식", "View as") }),
      viewSelect,
    ),
    bigViewBtn,
  );
  const viewNote = h("p", {
    class: "preview-view-note field__hint",
    text: L(
      "미리보기만 흑백·색각 필터로 보여 주고 있어요. 저장·인쇄 파일은 원래 색으로 만들어져요.",
      "This filter only affects the preview. Saved and printed files keep the original colors.",
    ),
    hidden: true,
  });
  const contrastBanner = createContrastBanner({ fix: (issue) => fixContrast(issue) });
  const stageHost = h("div", { class: "preview-stage-host", attrs: { "data-testid": "preview-stage-host" } });
  const notesEl = h("ul", { class: "preview-notes", attrs: { "aria-label": L("미리보기 안내", "Preview notes") } });
  const previewPanel = h(
    "section",
    {
      class: "preview-panel",
      id: "preview-panel",
      attrs: { role: "tabpanel", "aria-labelledby": `tab-${project.activeTemplate}` },
    },
    previewToolbar,
    previewSubbar,
    contrastBanner.el,
    stageHost,
    viewNote,
    notesEl,
  );

  // ── 미니 미리보기(작은 화면에서 메인 미리보기가 화면 밖일 때) ──
  const miniStage = h("div", { class: "mini-preview__stage" });
  const miniTitle = h("strong", { class: "mini-preview__title" });
  const miniSub = h("span", { class: "mini-preview__sub" });
  const miniGoBtn = h("button", {
    type: "button",
    class: "btn btn--primary btn--sm",
    text: L("미리보기로", "Go to preview"),
    on: {
      click: () => {
        previewPanel.scrollIntoView({
          block: "start",
          behavior: store.getState().settings.reducedMotion ? "auto" : "smooth",
        });
      },
    },
  });
  const miniBar = h(
    "aside",
    { class: "mini-preview", attrs: { "data-testid": "mini-preview", "aria-label": L("미니 미리보기", "Mini preview"), hidden: true } },
    miniStage,
    h("div", { class: "mini-preview__text" }, miniTitle, miniSub),
    miniGoBtn,
  );

  // ── 오른쪽: 브랜드 설정 패널 ────────────────────────────
  const controlCtx: KitControlContext = {
    getProject: () => store.getState().projects.find((item) => item.id === projectId) ?? project,
    update: (patch, announceText) => {
      history = pushHistory(history, cloneSnapshot(controlCtx.getProject()));
      const updated = store.updateProject(projectId, patch);
      if (updated) {
        if (announceText) announce(announceText);
        syncHistoryButtons();
      }
    },
    announce,
  };

  // 1) 이름
  let nameField!: TextFieldHandle;
  nameField = createTextField({
    id: "kit-name",
    label: L("브랜드 이름", "Brand name"),
    value: project.name,
    maxLength: 12,
    showCount: true,
    hint: L(
      "2~12자, 한글·영문·숫자·공백. 바꾸면 모든 템플릿에 바로 반영돼요.",
      "2–12 characters: Korean or English letters, numbers, and spaces. Changes apply to every template right away.",
    ),
    onInput: (value) => {
      const filtered = filterNameChars(value).slice(0, 12);
      if (filtered !== value) nameField.setValue(filtered);
      nameField.setError(null);
      controlCtx.update({ name: filtered });
    },
    onBlur: (value) => {
      const result = validateCustomName(value);
      if (!result.ok) {
        nameField.setError(result.reason);
        return;
      }
      nameField.setError(null);
      nameField.setValue(result.normalized);
      if (result.normalized !== value) controlCtx.update({ name: result.normalized });
    },
    onKeydown: (event, input) => {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      }
    },
  });
  const namePickerBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("후보 이름 다시 보기", "See name ideas again"),
    on: { click: () => openNamePicker() },
  });

  // 2) 슬로건
  let sloganField!: TextFieldHandle;
  sloganField = createTextField({
    id: "kit-slogan",
    label: L("슬로건 (선택)", "Slogan (optional)"),
    value: project.slogan,
    maxLength: SLOGAN_MAX,
    placeholder: L("예: 한입, 구름처럼 가벼운 팝콘", "e.g. Light as a cloud, one bite at a time"),
    showCount: true,
    hint: L("아래 추천 문구를 누르거나 직접 적어요. 30자까지.", "Tap a suggestion below or write your own. Up to 30 characters."),
    onInput: (value) => {
      const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), SLOGAN_MAX);
      if (filtered !== value) sloganField.setValue(filtered);
      controlCtx.update({ slogan: filtered });
    },
    onBlur: (value) => {
      const cleaned = normalizeWhitespace(value);
      if (cleaned !== value) {
        sloganField.setValue(cleaned);
        controlCtx.update({ slogan: cleaned });
      }
    },
  });
  const sloganChips = h("div", {
    class: "slogan-suggestions",
    attrs: { role: "group", "aria-label": L("추천 슬로건", "Suggested slogans") },
  });
  let sloganChipSignature = "";
  const clearSloganBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--xs",
    text: L("슬로건 비우기", "Clear slogan"),
    on: {
      click: () => {
        controlCtx.update({ slogan: "" }, L("슬로건을 비웠어요.", "Cleared the slogan."));
        sloganField.setValue("");
      },
    },
  });

  // 3) 팔레트
  const palettePicker = createPalettePicker(controlCtx);

  // 4) 폰트 — 선택한 페어의 글꼴만 불러온다. 다른 페어 견본은 마우스를 올리거나 포커스할 때 지연 로드한다.
  const fontRadios = new Map<FontPairId, HTMLInputElement>();
  const fontSamples = new Map<FontPairId, HTMLElement>();
  const sampleLoadedPairs = new Set<FontPairId>();
  const applyFontSample = (id: FontPairId) => {
    const sample = fontSamples.get(id);
    if (!sample) return;
    sample.style.fontFamily = titleFontStack(id);
    sample.classList.remove("font-option__sample--loading");
    sample.textContent = L("구름팝 간판", "Cloud Pop Sign");
    sample.removeAttribute("title");
  };
  const previewPairFont = (id: FontPairId) => {
    if (sampleLoadedPairs.has(id) || cleanupDone) return;
    void loadFontPair(id).then((ok) => {
      if (ok && !cleanupDone) {
        sampleLoadedPairs.add(id);
        applyFontSample(id);
      }
    });
  };
  const fontOptions = FONT_PAIRS.map((pair) => {
    const input = h("input", {
      type: "radio",
      class: "sr-only",
      name: "kit-font",
      value: pair.id,
      on: {
        change: () => {
          if (!input.checked) return;
          controlCtx.update({ fontPair: pair.id }, L(`‘${pair.name}’ 폰트를 골랐어요.`, `Chose the ‘${pair.name}’ font.`));
          loadFontsForPair(pair.id, true);
        },
      },
    });
    fontRadios.set(pair.id, input);
    // 글꼴을 아직 안 불러온 견본은 로딩 표시를 보여 주고, 마우스를 올리거나 포커스하면 실제 글꼴로 바꾼다
    const sample = h("span", {
      class: "font-option__sample font-option__sample--loading",
      text: L("견본 보기", "Preview sample"),
      attrs: {
        title: L(
          "마우스를 올리거나 선택하면 이 글꼴 견본을 불러와요",
          "Hover or select to load this font sample",
        ),
      },
    });
    fontSamples.set(pair.id, sample);
    return h(
      "label",
      {
        class: "font-option",
        on: {
          mouseenter: () => previewPairFont(pair.id),
          focusin: () => previewPairFont(pair.id),
        },
      },
      input,
      h(
        "span",
        { class: "font-option__body" },
        h(
          "span",
          { class: "font-option__text" },
          h("span", { class: "font-option__name", text: pair.name }),
          h("span", { class: "font-option__feel", text: pair.feel }),
        ),
        sample,
      ),
    );
  });
  const fontStatus = h("p", { class: "field__hint", attrs: { "aria-live": "polite" } });
  const loadFontsForPair = (pair: FontPairId, showLoading = false) => {
    if (showLoading) fontStatus.textContent = L("폰트를 불러오는 중…", "Loading font…");
    void loadFontPair(pair).then((ok) => {
      if (cleanupDone) return;
      if (ok) {
        fontStatus.textContent = "";
        sampleLoadedPairs.add(pair);
        applyFontSample(pair);
        refreshPreview();
      } else {
        fontStatus.textContent = L(
          "폰트를 불러오지 못해 기본 글꼴로 보여요. 인터넷 연결을 확인한 뒤 다시 열어 보세요.",
          "Couldn't load the font, so a fallback font is shown. Check your internet connection and reopen.",
        );
        refreshPreview();
      }
    });
  };

  // 5) 심볼
  const symbolPicker = createSymbolPicker(controlCtx);

  // 6) 배치·패턴
  const layoutGroup = createSegmented<LayoutId>({
    name: "kit-layout",
    label: L("워드마크 배치", "Wordmark layout"),
    options: LAYOUTS.map((value) => ({ value, label: LAYOUT_LABELS[value] })),
    onChange: (value) => controlCtx.update({ layout: value }),
  });
  const patternGroup = createSegmented<PatternId>({
    name: "kit-pattern",
    label: L("배경 패턴", "Background pattern"),
    options: PATTERNS.map((value) => ({ value, label: PATTERN_LABELS[value] })),
    onChange: (value) => controlCtx.update({ backgroundPattern: value }),
  });

  // 7) 템플릿별 설정
  const signAlignGroup = createSegmented<BrandProject["signAlign"]>({
    name: "kit-sign-align",
    label: L("간판 정렬", "Sign alignment"),
    options: [
      { value: "left", label: L("좌측 정렬", "Left") },
      { value: "center", label: L("중앙 정렬", "Center") },
    ],
    onChange: (value) => controlCtx.update({ signAlign: value }),
  });
  const signOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "sign" } },
    h("h2", { class: "kit-section__title", text: L("간판 설정", "Sign settings") }),
    signAlignGroup.el,
  );

  const logoModeGroup = createSegmented<BrandProject["logoMode"]>({
    name: "kit-logo-mode",
    label: L("로고 구성", "Logo style"),
    options: [
      { value: "full", label: L("심볼 + 이름", "Symbol + name") },
      { value: "symbolOnly", label: L("심볼만", "Symbol only") },
    ],
    onChange: (value) => controlCtx.update({ logoMode: value }),
  });
  const logoBgGroup = createSegmented<"bg" | "transparent">({
    name: "kit-logo-bg",
    label: L("로고 배경", "Logo background"),
    options: [
      { value: "bg", label: L("배경 있음", "With background") },
      { value: "transparent", label: L("투명 (PNG)", "Transparent (PNG)") },
    ],
    onChange: (value) => controlCtx.update({ logoTransparent: value === "transparent" }),
  });
  const logoSizeGroup = createSegmented<"1080" | "2048">({
    name: "kit-logo-size",
    label: L("로고 PNG 크기", "Logo PNG size"),
    options: [
      { value: "1080", label: "1080×1080" },
      { value: "2048", label: "2048×2048" },
    ],
    onChange: (value) => controlCtx.update({ logoPngSize: value }),
  });
  const logoOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "logo" } },
    h("h2", { class: "kit-section__title", text: L("로고 카드 설정", "Logo card settings") }),
    logoModeGroup.el,
    logoBgGroup.el,
    logoSizeGroup.el,
    h("p", {
      class: "field__hint",
      text: L(
        "‘투명 (PNG)’은 로고 카드 PNG 저장에만 반영돼요. 미리보기의 체크무늬는 투명을 뜻해요.",
        "‘Transparent (PNG)’ only applies when saving the logo card as PNG. The checkerboard in the preview means transparency.",
      ),
    }),
  );

  const menuEditor = createMenuEditor(controlCtx);
  const menuOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "menu" } },
    h("h2", { class: "kit-section__title", text: L("메뉴판 설정", "Menu settings") }),
    menuEditor.el,
  );

  const posterEditor = createPosterEditor(controlCtx);
  const posterOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "poster" } },
    h("h2", { class: "kit-section__title", text: L("포스터 설정", "Poster settings") }),
    posterEditor.el,
  );

  const guidePrintBtn = h("button", {
    type: "button",
    class: "btn btn--primary btn--sm btn-pulse",
    text: L("브랜드 가이드 인쇄", "Print brand guide"),
    attrs: { "data-testid": "print-guide-panel" },
    on: { click: () => void printGuideFromPanel() },
  });
  const guideOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "guide" } },
    h("h2", { class: "kit-section__title", text: L("브랜드 가이드 카드", "Brand guide card") }),
    h("p", {
      class: "field__hint",
      text: L(
        "로고 가로형·세로형, 팔레트 5색과 hex 코드, 폰트 견본, 슬로건, 사용 팁 3가지, 라이선스와 상표 확인 안내가 A4 한 장에 담겨요.",
        "Fits on one A4 page: horizontal and vertical logos, 5 palette colors with hex codes, a font sample, slogan, 3 usage tips, and license and trademark notes.",
      ),
    }),
    h("div", { class: "kit-inline-actions" }, guidePrintBtn),
  );

  // 명함 설정: 연락처 두 줄 + 정렬
  const cardAlignGroup = createSegmented<BrandProject["signAlign"]>({
    name: "kit-card-align",
    label: L("명함 정렬", "Business card alignment"),
    options: [
      { value: "left", label: L("좌측 정렬", "Left") },
      { value: "center", label: L("중앙 정렬", "Center") },
    ],
    onChange: (value) => controlCtx.update({ signAlign: value }),
  });
  let cardLine1!: TextFieldHandle;
  cardLine1 = createTextField({
    id: "card-line1",
    label: L("연락처 첫째 줄 (선택)", "Contact line 1 (optional)"),
    value: project.cardInfo.line1,
    maxLength: CARD_LINE_MAX,
    showCount: true,
    placeholder: L("예: 010-1234-5678", "e.g. 010-1234-5678"),
    onInput: (value) => {
      const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), CARD_LINE_MAX);
      if (filtered !== value) cardLine1.setValue(filtered);
      controlCtx.update({ cardInfo: { ...controlCtx.getProject().cardInfo, line1: filtered } });
    },
    onBlur: (value) => {
      const cleaned = normalizeWhitespace(value);
      if (cleaned !== value) {
        cardLine1.setValue(cleaned);
        controlCtx.update({ cardInfo: { ...controlCtx.getProject().cardInfo, line1: cleaned } });
      }
    },
  });
  let cardLine2!: TextFieldHandle;
  cardLine2 = createTextField({
    id: "card-line2",
    label: L("연락처 둘째 줄 (선택)", "Contact line 2 (optional)"),
    value: project.cardInfo.line2,
    maxLength: CARD_LINE_MAX,
    showCount: true,
    placeholder: L("예: @cloudpop / 2층 3반", "e.g. @cloudpop / 2F, Class 3"),
    onInput: (value) => {
      const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), CARD_LINE_MAX);
      if (filtered !== value) cardLine2.setValue(filtered);
      controlCtx.update({ cardInfo: { ...controlCtx.getProject().cardInfo, line2: filtered } });
    },
    onBlur: (value) => {
      const cleaned = normalizeWhitespace(value);
      if (cleaned !== value) {
        cardLine2.setValue(cleaned);
        controlCtx.update({ cardInfo: { ...controlCtx.getProject().cardInfo, line2: cleaned } });
      }
    },
  });
  const cardOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "card" } },
    h("h2", { class: "kit-section__title", text: L("명함 설정", "Business card settings") }),
    cardLine1.wrap,
    cardLine2.wrap,
    cardAlignGroup.el,
    h("p", {
      class: "field__hint",
      text: L(
        "명함은 90×54mm예요. PNG(1800×1080)로 저장하거나 A4 한 장에 8장을 배열해 인쇄할 수 있어요.",
        "Business cards are 90×54mm. Save as PNG (1800×1080) or print 8 per A4 page.",
      ),
    }),
  );

  // SNS 스토리 설정
  const storyOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "story" } },
    h("h2", { class: "kit-section__title", text: L("SNS 스토리 설정", "SNS story settings") }),
    h("p", {
      class: "field__hint",
      text: L(
        "포스터에 입력한 행사 제목·소개·날짜·시간·장소·프로그램·QR 링크를 그대로 사용해요.",
        "Uses the event title, intro, date, time, place, schedule, and QR link entered for the poster.",
      ),
    }),
    h(
      "div",
      { class: "kit-inline-actions" },
      h("button", {
        type: "button",
        class: "btn btn--ghost btn--sm",
        text: L("포스터 입력 고치기", "Edit poster details"),
        on: { click: () => selectTemplate("poster") },
      }),
    ),
  );

  // 현수막 설정
  const bannerAlignGroup = createSegmented<BrandProject["signAlign"]>({
    name: "kit-banner-align",
    label: L("현수막 정렬", "Banner alignment"),
    options: [
      { value: "left", label: L("좌측 정렬", "Left") },
      { value: "center", label: L("중앙 정렬", "Center") },
    ],
    onChange: (value) => controlCtx.update({ signAlign: value }),
  });
  const bannerOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "banner" } },
    h("h2", { class: "kit-section__title", text: L("현수막 설정", "Banner settings") }),
    bannerAlignGroup.el,
    h("p", {
      class: "field__hint",
      text: L(
        "현수막은 1600×400 가로 4:1이에요. PNG는 2배(3200×800)로 저장돼요. 정렬은 간판과 같은 설정을 써요.",
        "Banners are 1600×400 (4:1 landscape). PNG is saved at 2× (3200×800). Alignment uses the same setting as the sign.",
      ),
    }),
  );

  // 브랜드 기획서(선택 이유 3가지 + 워크시트 인쇄)
  const storyDescriptors: Array<[keyof StoryFields, string, string]> = [
    [
      "nameReason",
      L("이름을 고른 이유", "Why we chose this name"),
      L(
        "예: 키워드 ‘팝콘’과 ‘구름’이 한눈에 떠올라서",
        "e.g. The keywords ‘popcorn’ and ‘cloud’ come to mind right away",
      ),
    ],
    [
      "lookReason",
      L("색·글자·심볼을 고른 이유", "Why we chose these colors, fonts, and symbol"),
      L(
        "예: 노란색과 동글동글한 글씨로 귀여운 느낌을 주고 싶어서",
        "e.g. Yellow and round lettering give the brand a cute feel",
      ),
    ],
    [
      "remember",
      L("손님이 기억했으면 하는 한 가지", "One thing customers should remember"),
      L("예: 한입에 쏙, 구름처럼 가벼운 팝콘", "e.g. Light as a cloud popcorn, in one bite"),
    ],
  ];
  const storyFields = new Map<keyof StoryFields, TextFieldHandle>();
  for (const [key, label, placeholder] of storyDescriptors) {
    let handle!: TextFieldHandle;
    handle = createTextField({
      id: `story-${key}`,
      label,
      value: project.story[key],
      maxLength: STORY_MAX,
      placeholder,
      multiline: true,
      rows: 2,
      showCount: true,
      onInput: (value) => {
        const filtered = sliceChars(
          value.replace(/[\r\n\t]+/g, " ").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ""),
          STORY_MAX,
        );
        if (filtered !== value) handle.setValue(filtered);
        controlCtx.update({ story: { ...controlCtx.getProject().story, [key]: filtered } });
      },
      onBlur: (value) => {
        const cleaned = normalizeWhitespace(value);
        if (cleaned !== value) {
          handle.setValue(cleaned);
          controlCtx.update({ story: { ...controlCtx.getProject().story, [key]: cleaned } });
        }
      },
    });
    storyFields.set(key, handle);
  }
  const worksheetBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("기획서 워크시트 인쇄 (A4)", "Print plan worksheet (A4)"),
    attrs: { "data-testid": "print-worksheet" },
    on: { click: () => void printWorksheet() },
  });
  async function printWorksheet(): Promise<void> {
    try {
      await printBrandWorksheet(controlCtx.getProject());
      announce(
        L(
          "브랜드 기획서 워크시트를 인쇄 창으로 열었어요.",
          "Opened the brand plan worksheet in the print dialog.",
        ),
      );
    } catch (error) {
      console.error(error);
      showToast(
        L(
          "인쇄 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.",
          "Couldn't open the print dialog. Please try again in a moment.",
        ),
        { tone: "error" },
      );
    }
  }
  const storySection = h(
    "section",
    { class: "kit-section", attrs: { "data-testid": "story-section" } },
    h("h2", { class: "kit-section__title", text: L("브랜드 기획서", "Brand plan") }),
    h("p", {
      class: "field__hint",
      text: L(
        "선택한 이유를 적어 두면 기획서 워크시트로 인쇄돼요. ‘손님이 기억했으면 하는 한 가지’는 브랜드 가이드 카드에도 한 줄로 들어가요.",
        "Write down your reasons and they'll print on the planning worksheet. ‘One thing customers should remember’ also appears as a line on the brand guide card.",
      ),
    }),
    storyDescriptors.map(([key]) => (storyFields.get(key) as TextFieldHandle).wrap),
    h("div", { class: "kit-inline-actions" }, worksheetBtn),
  );

  const exportJsonBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("JSON 내보내기", "Export JSON"),
    attrs: { "data-testid": "export-json" },
    on: {
      click: () => {
        try {
          const result = exportProjectJson(controlCtx.getProject());
          showToast(
            L(`프로젝트 JSON을 저장했어요. (${result.filename})`, `Saved the project JSON. (${result.filename})`),
            { tone: "success" },
          );
          announce(
            L(
              `프로젝트 JSON을 저장했어요. 파일 이름은 ${result.filename}이에요.`,
              `Saved the project JSON. The file name is ${result.filename}.`,
            ),
          );
        } catch (error) {
          console.error(error);
          showToast(L("JSON 파일을 만들지 못했어요.", "Couldn't create the JSON file."), { tone: "error" });
        }
      },
    },
  });
  const fileSection = h(
    "section",
    { class: "kit-section" },
    h("h2", { class: "kit-section__title", text: L("프로젝트 파일", "Project file") }),
    h("p", {
      class: "field__hint",
      text: L(
        "브랜드 키트를 JSON 파일로 내보내 다른 기기에서 가져올 수 있어요. 홈 아래 ‘JSON 가져오기’로 불러와요.",
        "Export your brand kit as a JSON file to bring it to another device. Load it with ‘Import JSON’ at the bottom of the home page.",
      ),
    }),
    h("div", { class: "kit-inline-actions" }, exportJsonBtn),
  );

  const templateOptionSections = new Map<TemplateId, HTMLElement>([
    ["sign", signOptions],
    ["logo", logoOptions],
    ["menu", menuOptions],
    ["poster", posterOptions],
    ["guide", guideOptions],
    ["card", cardOptions],
    ["story", storyOptions],
    ["banner", bannerOptions],
  ]);

  const panel = h(
    "aside",
    { class: "kit-panel", attrs: { "aria-label": L("브랜드 설정", "Brand settings") } },
    h("h2", { class: "kit-panel__title", text: L("브랜드 설정", "Brand settings") }),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: L("이름", "Name") }),
      nameField.wrap,
      h("div", { class: "kit-inline-actions" }, namePickerBtn),
    ),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: L("슬로건", "Slogan") }),
      sloganField.wrap,
      sloganChips,
      h("div", { class: "kit-inline-actions", id: "clear-slogan-slot" }, clearSloganBtn),
    ),
    h("section", { class: "kit-section" }, h("h2", { class: "kit-section__title", text: L("팔레트", "Palette") }), palettePicker.el),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: L("폰트", "Fonts") }),
      h(
        "div",
        { class: "font-options", attrs: { role: "radiogroup", "aria-label": L("폰트 페어 6종 (OFL)", "6 font pairs (OFL)") } },
        fontOptions,
      ),
      fontStatus,
      h("p", {
        class: "field__hint",
        text: L(
          "폰트 6종은 모두 OFL 라이선스라 수업·상업 인쇄물에 자유롭게 쓸 수 있어요.",
          "All 6 fonts are under the OFL license, so you can use them freely in classroom and commercial print.",
        ),
      }),
    ),
    h("section", { class: "kit-section" }, h("h2", { class: "kit-section__title", text: L("심볼", "Symbol") }), symbolPicker.el),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: L("배치와 패턴", "Layout & pattern") }),
      layoutGroup.el,
      patternGroup.el,
    ),
    storySection,
    fileSection,
    ...TEMPLATE_IDS.map((id) => templateOptionSections.get(id) as HTMLElement),
  );

  // 색각 이상 시뮬레이션용 SVG 필터 (미리보기에만 적용)
  const cvdDefs = h("div", { class: "svg-defs", attrs: { "aria-hidden": "true" } });
  cvdDefs.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" focusable="false"><defs><filter id="tbl-cvd-protanopia" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter><filter id="tbl-cvd-deuteranopia" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter><filter id="tbl-cvd-tritanopia" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 0.95 0.05 0 0  0 0 0.433 0.567 0  0 0 0 1 0"/></filter></defs></svg>`;

  const kitLayout = h(
    "main",
    { id: "main", class: "kit", tabindex: -1 },
    h("div", { class: "kit__layout" }, rail, previewPanel, panel),
  );
  const screen = h(
    "div",
    { class: "screen screen--kit" },
    header.el,
    kitLayout,
    miniBar,
    cvdDefs,
    announceEl,
  );
  replaceChildren(root, screen);
  document.title = `${project.name || L("브랜드", "Brand")} · ${L("브랜드 간판 연구소", "Tiny Brand Lab")}`;

  // ── 미리보기 렌더·스케일 ────────────────────────────────
  let currentPreview: { stage: HTMLElement; scaler: HTMLElement; result: TemplateRenderResult } | null = null;
  let overflowWarnings: string[] = [];
  const filterForMode = (mode: PreviewViewMode): string => {
    if (mode === "grayscale") return "grayscale(1)";
    if (mode === "color") return "none";
    return `url(#tbl-cvd-${mode})`;
  };
  function applyViewMode(): void {
    if (currentPreview) currentPreview.scaler.style.filter = filterForMode(viewMode);
    viewNote.hidden = viewMode === "color";
  }

  const applyScale = () => {
    if (!currentPreview) return;
    const meta = TEMPLATES[project.activeTemplate];
    const hostWidth = stageHost.clientWidth;
    if (hostWidth <= 0) return;
    const scale = hostWidth / meta.width;
    currentPreview.scaler.style.transform = `scale(${scale})`;
    currentPreview.stage.style.aspectRatio = `${meta.width} / ${meta.height}`;
    currentPreview.scaler.style.filter = filterForMode(viewMode);
  };

  const resizeObserver =
    typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => applyScale()) : null;
  resizeObserver?.observe(stageHost);

  const refreshPreview = () => {
    if (cleanupDone || previewScheduled) return;
    previewScheduled = true;
    previewRaf = window.requestAnimationFrame(() => {
      previewScheduled = false;
      if (cleanupDone) return;
      const template = project.activeTemplate;
      const meta = TEMPLATES[template];
      const preview = createScaledPreview(project, template);
      currentPreview = { stage: preview.stage, scaler: preview.scaler, result: preview.result };
      overflowWarnings = preview.result.warnings;
      preview.stage.setAttribute("role", "img");
      preview.stage.setAttribute("aria-label", previewSummary(project, template));
      preview.stage.classList.toggle(
        "preview-stage--checker",
        template === "logo" && project.logoTransparent,
      );
      replaceChildren(stageHost, preview.stage);

      // 미니 미리보기 내용도 같은 템플릿으로 갱신 (메인 미리보기와 클래스가 겹치지 않게 바꾼다)
      const mini = createScaledPreview(project, template);
      mini.stage.className = "mini-preview__frame";
      mini.scaler.className = "mini-preview__scaler";
      const miniWidth = 148;
      mini.stage.style.width = `${miniWidth}px`;
      mini.stage.style.height = `${Math.round((meta.height / meta.width) * miniWidth)}px`;
      mini.stage.style.aspectRatio = "auto";
      mini.stage.style.boxShadow = "none";
      mini.stage.setAttribute("aria-hidden", "true");
      mini.scaler.style.transform = `scale(${miniWidth / meta.width})`;
      mini.scaler.style.filter = filterForMode(viewMode);
      replaceChildren(miniStage, mini.stage);
      miniTitle.textContent = meta.label;
      miniSub.textContent = project.name || L("이름 없음", "Untitled");

      applyScale();
      applyViewMode();
      updateNotes();
      updateExportButtons();
    });
  };

  // ── 미니 미리보기 표시 규칙 (작은 화면 + 메인 미리보기가 화면 밖) ──
  const smallScreenQuery =
    typeof window.matchMedia === "function" ? window.matchMedia("(max-width: 1080px)") : null;
  let previewInView = true;
  const updateMiniVisibility = () => {
    const small = smallScreenQuery ? smallScreenQuery.matches : false;
    miniBar.hidden = !(small && !previewInView && !cleanupDone);
  };
  const previewObserver =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            previewInView = entries[0]?.isIntersecting ?? true;
            updateMiniVisibility();
          },
          { threshold: 0.01 },
        )
      : null;
  previewObserver?.observe(stageHost);
  smallScreenQuery?.addEventListener?.("change", updateMiniVisibility);

  // ── 크게 보기 대화상자 ──────────────────────────────────
  let closeBigPreview: (() => void) | null = null;
  function openBigPreview(): void {
    if (closeBigPreview) return;
    const template = project.activeTemplate;
    const meta = TEMPLATES[template];
    let stageBox: HTMLElement | null = null;
    let onResize: (() => void) | null = null;
    const render = () => {
      if (!stageBox) return;
      const big = createScaledPreview(project, template);
      const maxW = stageBox.clientWidth || 900;
      const maxH = Math.max(260, Math.min(window.innerHeight * 0.72, 820));
      const scale = Math.min(maxW / meta.width, maxH / meta.height);
      big.stage.style.width = `${Math.round(meta.width * scale)}px`;
      big.stage.style.height = `${Math.round(meta.height * scale)}px`;
      big.stage.style.aspectRatio = "auto";
      big.scaler.style.transform = `scale(${scale})`;
      big.scaler.style.filter = filterForMode(viewMode);
      big.stage.setAttribute("role", "img");
      big.stage.setAttribute("aria-label", previewSummary(project, template));
      big.stage.classList.toggle(
        "preview-stage--checker",
        template === "logo" && project.logoTransparent,
      );
      replaceChildren(stageBox, big.stage);
    };
    const handle = openModal({
      title: L(`${meta.label} 크게 보기`, `Enlarged ${meta.label}`),
      size: "xl",
      className: "modal--big-preview",
      content: h(
        "div",
        { class: "big-preview" },
        h("div", { class: "big-preview__stage", attrs: { "data-testid": "big-preview-stage" } }),
        h("p", {
          class: "field__hint big-preview__hint",
          text: L(
            "Esc 키로 닫을 수 있어요. 저장·인쇄는 편집 화면의 버튼을 눌러 주세요.",
            "Press Esc to close. Use the buttons on the editing screen to save or print.",
          ),
        }),
      ),
      buttons: [{ label: L("닫기", "Close"), variant: "primary" }],
      onClose: () => {
        if (onResize) window.removeEventListener("resize", onResize);
        closeBigPreview = null;
      },
    });
    closeBigPreview = () => handle.close();
    stageBox = handle.dialog.querySelector<HTMLElement>(".big-preview__stage");
    render();
    window.requestAnimationFrame(() => render());
    onResize = () => render();
    window.addEventListener("resize", onResize);
  }

  // ── 내보내기 상태·안내 ──────────────────────────────────
  const templateSettings = (): Settings => store.getState().settings;

  const setExportingState = () => {
    pngBtn.textContent =
      exporting && exportingKind === "png" ? L("PNG 만드는 중…", "Creating PNG…") : L("PNG 저장", "Save PNG");
    pngBtn.setAttribute("aria-busy", exporting && exportingKind === "png" ? "true" : "false");
    previewPanel.classList.toggle("preview-panel--busy", exporting);
  };

  const updateExportButtons = () => {
    const template = project.activeTemplate;
    const meta = TEMPLATES[template];
    const settings = templateSettings();
    const pngVisible = meta.pngPixelRatio !== null;
    const printVisible = meta.printable;
    pngBtn.hidden = !pngVisible;
    printBtn.hidden = !printVisible;

    const pngCheck: ExportCheck = checkExport(project, template, "png", {
      contrastWarnings: settings.contrastWarnings,
    });
    const printCheck: ExportCheck = checkExport(project, template, "print", {
      contrastWarnings: settings.contrastWarnings,
    });

    pngBtn.disabled = exporting || !pngVisible || !pngCheck.ok;
    printBtn.disabled = exporting || !printVisible || !printCheck.ok;

    // 주 저장 버튼에만 금빛 펄스 강조
    pngBtn.className = `btn btn--sm ${printVisible ? "btn--ghost" : "btn--primary btn-pulse"}`;
    printBtn.className = "btn btn--sm btn--primary btn-pulse";
    pngBtn.title = pngBtn.disabled && !exporting ? (pngCheck.reason ?? "") : "";
    printBtn.title = printBtn.disabled && !exporting ? (printCheck.reason ?? "") : "";
    setExportingState();
  };

  const updateNotes = () => {
    const template = project.activeTemplate;
    const meta = getTemplate(template);
    const notes: HTMLElement[] = [];
    for (const warning of overflowWarnings) {
      notes.push(h("li", { class: "preview-note preview-note--warn", text: `⚠ ${warning}` }));
    }
    const pngCheck =
      meta.pngPixelRatio !== null
        ? checkExport(project, template, "png", { contrastWarnings: false })
        : null;
    const printCheck = meta.printable
      ? checkExport(project, template, "print", { contrastWarnings: false })
      : null;

    if (template === "menu" && project.menuItems.length < MENU_MIN_ITEMS) {
      notes.push(
        h("li", {
          class: "preview-note preview-note--warn",
          text: L(
            `메뉴를 ${MENU_MIN_ITEMS}개 이상 채워야 메뉴판을 저장·인쇄할 수 있어요.`,
            `Add at least ${MENU_MIN_ITEMS} menu items to save or print the menu.`,
          ),
        }),
      );
    } else {
      const reason = pngCheck && !pngCheck.ok ? pngCheck.reason : printCheck && !printCheck.ok ? printCheck.reason : undefined;
      if (reason) {
        notes.push(h("li", { class: "preview-note preview-note--warn", text: reason }));
      }
    }
    if ((template === "poster" || template === "story") && project.poster.eventTitle.trim().length > 0) {
      const empty = posterEmptyFields(project);
      if (empty.length > 0) {
        notes.push(
          h("li", {
            class: "preview-note",
            text: L(`비어 있어서 빠지는 항목: ${empty.join(", ")}`, `Left blank and omitted: ${empty.join(", ")}`),
          }),
        );
      }
      const link = project.poster.link.trim();
      if (link.length > 0 && !isValidPosterLink(link)) {
        notes.push(
          h("li", {
            class: "preview-note preview-note--warn",
            text: L(
              "링크 주소가 http:// 또는 https://로 시작하지 않아 QR 코드를 넣지 않아요.",
              "The link doesn't start with http:// or https://, so no QR code is added.",
            ),
          }),
        );
      }
    }
    if (template === "logo" && project.logoTransparent) {
      notes.push(
        h("li", {
          class: "preview-note",
          text: L("배경이 투명한 PNG로 저장돼요.", "Saved as a PNG with a transparent background."),
        }),
      );
    }
    const pngRatio = pngPixelRatioFor(project, template);
    if (pngRatio !== null) {
      const width = Math.round(meta.width * pngRatio);
      const height = Math.round(meta.height * pngRatio);
      notes.push(h("li", { class: "preview-note preview-note--info", text: `PNG ${width}×${height}px` }));
    }
    if (meta.printable) {
      notes.push(
        h("li", {
          class: "preview-note preview-note--info",
          text:
            template === "card"
              ? L(
                  "인쇄: A4 세로 1장에 명함 8장 배열 (90×54mm, 인쇄 창에서 ‘PDF로 저장’ 선택)",
                  "Print: 8 cards per A4 portrait page (90×54mm, choose ‘Save as PDF’ in the print dialog)",
                )
              : L(
                  "인쇄: A4 세로 1장 (인쇄 창에서 ‘PDF로 저장’ 선택)",
                  "Print: 1 A4 portrait page (choose ‘Save as PDF’ in the print dialog)",
                ),
        }),
      );
    }
    replaceChildren(notesEl, ...notes);
  };

  // ── 대비 경고·고치기 ────────────────────────────────────
  function fixContrast(issue: PaletteContrastIssue) {
    const current = controlCtx.getProject();
    const tokens = effectiveTokens(current);
    if (!issue.suggestion) return;
    const nextTokens = { ...tokens, [issue.token]: issue.suggestion };
    const ratio = contrastRatio(nextTokens[issue.token], nextTokens.background);
    const ratioText = formatRatio(ratio);
    const label = issue.token === "text" ? "글자색" : "포인트색";
    controlCtx.update(
      {
        paletteId: null,
        customPalette: nextTokens,
        contrastAcknowledged: false,
      },
      L(
        `‘고치기’로 ${label}을 바꿨어요. 대비가 ${ratioText}${josa(ratioText, "이/가")} 되었어요.`,
        `Changed the ${issue.token === "text" ? "text color" : "accent color"} with ‘Fix’. Contrast is now ${ratioText}.`,
      ),
    );
    showToast(L(`대비를 ${ratioText}로 맞췄어요.`, `Adjusted contrast to ${ratioText}.`), { tone: "success" });
  }

  // ── 내보내기 실행 ───────────────────────────────────────
  async function runExport(kind: ExportKind, templateOverride?: TemplateId) {
    if (exporting) return;
    const current = controlCtx.getProject();
    const template = templateOverride ?? current.activeTemplate;
    const settings = templateSettings();
    const check = checkExport(current, template, kind, {
      contrastWarnings: settings.contrastWarnings,
    });
    if (!check.ok) {
      await alertDialog({
        title: L("아직 저장할 수 없어요", "Can't save yet"),
        message: check.reason ?? L("잠시 뒤 다시 시도해 주세요.", "Please try again in a moment."),
        okLabel: L("확인", "OK"),
      });
      return;
    }
    if (check.notices.length > 0) {
      const proceed = await confirmDialog({
        title: L("비어 있는 항목이 있어요", "Some fields are empty"),
        message: check.notices.join(" "),
        confirmLabel: L("이대로 계속", "Continue anyway"),
        cancelLabel: L("돌아가기", "Go back"),
      });
      if (!proceed) return;
    }
    if (check.needsContrastConfirm) {
      const tokens = effectiveTokens(current);
      const textIssue = paletteWarnings(tokens).find((item) => item.token === "text" && item.low);
      const ratioText = formatRatio(textIssue?.ratio ?? contrastRatio(tokens.text, tokens.background));
      const proceed = await confirmDialog({
        title: L("대비가 낮아요", "Low contrast"),
        message: L(
          `글자색과 배경색의 대비가 ${ratioText}로 기준 4.5:1보다 낮아요. 이대로 저장하면 읽기 어려울 수 있어요. 계속할까요?`,
          `The contrast between the text and background is ${ratioText}, below the 4.5:1 guideline. It may be hard to read if you save it as is. Continue?`,
        ),
        confirmLabel: L("이대로 저장", "Save anyway"),
        cancelLabel: L("돌아가기", "Go back"),
      });
      if (!proceed) return;
      store.updateProject(projectId, { contrastAcknowledged: true });
    }

    const latest = controlCtx.getProject();
    if (kind === "png") {
      exporting = true;
      exportingKind = "png";
      updateExportButtons();
      try {
        const result = await exportTemplatePng(latest, template);
        showToast(L(`PNG를 저장했어요. (${result.filename})`, `Saved the PNG. (${result.filename})`), {
          tone: "success",
        });
        announce(
          L(
            `PNG를 저장했어요. 파일 이름은 ${result.filename}이에요.`,
            `Saved the PNG. The file name is ${result.filename}.`,
          ),
        );
      } catch (error) {
        console.error(error);
        const printable = TEMPLATES[template].printable;
        // 대화상자를 띄우기 전에 버튼을 다시 누를 수 있게 상태를 푼다
        exporting = false;
        exportingKind = null;
        if (!cleanupDone) updateExportButtons();
        openModal({
          title: L("PNG를 만들지 못했어요", "Couldn't create the PNG"),
          size: "sm",
          content: h("p", {
            class: "modal__message",
            text: printable
              ? L(
                  "이미지를 만들지 못했어요. 다시 시도하거나 인쇄로 저장해 주세요.",
                  "Couldn't create the image. Try again or save it by printing.",
                )
              : L(
                  "이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.",
                  "Couldn't create the image. Please try again in a moment.",
                ),
          }),
          buttons: printable
            ? [
                { label: L("닫기", "Close"), variant: "ghost" },
                {
                  label: L("인쇄로 저장", "Save by printing"),
                  variant: "primary",
                  autofocus: true,
                  action: (close) => {
                    close();
                    void runExport("print", template);
                  },
                },
              ]
            : [{ label: L("닫기", "Close"), variant: "primary", autofocus: true }],
        });
      } finally {
        exporting = false;
        exportingKind = null;
        if (!cleanupDone) updateExportButtons();
      }
    } else {
      try {
        await printTemplate(latest, template);
        announce(
          L(
            "인쇄 창을 열었어요. PDF로 저장하려면 인쇄 대상을 ‘PDF로 저장’으로 골라 주세요.",
            "Opened the print dialog. To save as PDF, choose ‘Save as PDF’ as the printer.",
          ),
        );
      } catch (error) {
        console.error(error);
        await alertDialog({
          title: L("인쇄를 열지 못했어요", "Couldn't open printing"),
          message: L(
            "인쇄 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.",
            "Couldn't open the print dialog. Please try again in a moment.",
          ),
          okLabel: L("확인", "OK"),
        });
      }
    }
  }

  async function printGuideFromPanel() {
    if (exporting) return;
    if (controlCtx.getProject().activeTemplate !== "guide") {
      controlCtx.update({ activeTemplate: "guide" });
    }
    await runExport("print", "guide");
  }

  // ── 이름 후보 다시 보기 ─────────────────────────────────
  function openNamePicker() {
    let variant = Math.min(MAX_VARIANT, controlCtx.getProject().variant);
    let pickerLive: HTMLElement | null = null;
    let pickerList: HTMLElement | null = null;
    let pickerVariant: HTMLElement | null = null;
    let pickerNext: HTMLButtonElement | null = null;
    let pickName: (name: string) => void = () => undefined;

    openModal({
      title: L("이름 후보 다시 보기", "See name ideas again"),
      size: "md",
      content: (close) => {
        const base = controlCtx.getProject();
        const renderList = (announceChange: boolean) => {
          const names = generateNames({ keywords: base.keywords, tone: base.tone, variant });
          if (!pickerList) return;
          replaceChildren(
            pickerList,
            ...names.map((candidate, index) =>
              h(
                "div",
                { class: "name-picker__item" },
                h("span", { class: "candidate-card__num", text: String(index + 1), attrs: { "aria-hidden": "true" } }),
                h(
                  "div",
                  { class: "name-picker__text" },
                  h("strong", { class: "name-picker__name", text: candidate.name }),
                  h("span", { class: "name-picker__feel", text: `${candidate.feel} · ${candidate.reason}` }),
                ),
                h("button", {
                  type: "button",
                  class: "btn btn--primary btn--sm",
                  text: L("이 이름 쓰기", "Use this name"),
                  attrs: {
                    "aria-label": L(
                      `${candidate.name} 이름으로 정하기`,
                      `Choose ${candidate.name} as the name`,
                    ),
                  },
                  on: { click: () => pickName(candidate.name) },
                }),
              ),
            ),
          );
          if (pickerVariant) {
            pickerVariant.textContent = L(
              `변형 ${variant + 1} / ${MAX_VARIANT + 1}`,
              `Variation ${variant + 1} / ${MAX_VARIANT + 1}`,
            );
          }
          if (pickerNext) pickerNext.disabled = variant >= MAX_VARIANT;
          if (announceChange && pickerLive) {
            pickerLive.textContent = L(
              `새 이름 후보 5개를 만들었어요. (변형 ${variant + 1})`,
              `Created 5 new name ideas. (Variation ${variant + 1})`,
            );
          }
        };
        pickName = (name: string) => {
          controlCtx.update(
            { name, nameSource: "generated" },
            L(`이름을 ‘${name}’으로 정했어요.`, `Set the name to ‘${name}’.`),
          );
          close();
        };
        pickerList = h("div", { class: "name-picker__list" });
        pickerVariant = h("span", { class: "names-variant" });
        pickerLive = h("p", { class: "sr-only", attrs: { "aria-live": "polite" } });
        pickerNext = h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("다른 느낌 보기 ↻", "Another vibe ↻"),
          on: {
            click: () => {
              if (variant >= MAX_VARIANT) return;
              variant += 1;
              renderList(true);
            },
          },
        });
        renderList(false);
        return h(
          "div",
          { class: "name-picker" },
          h("p", {
            class: "field__hint",
            text: L(
              "지금 키워드와 분위기로 만든 후보예요. 하나를 고르면 브랜드 이름이 바뀌어요.",
              "These ideas come from your current keywords and vibe. Pick one to change the brand name.",
            ),
          }),
          h(
            "div",
            { class: "names-toolbar" },
            h(
              "div",
              { class: "names-summary" },
              h("span", { class: "tag-static", text: `#${base.keywords[0]}` }),
              h("span", { class: "tag-static", text: `#${base.keywords[1]}` }),
              pickerVariant,
            ),
            pickerNext,
          ),
          pickerLive,
          pickerList,
        );
      },
      buttons: [{ label: L("닫기", "Close"), variant: "ghost" }],
    });
  }

  // ── 템플릿 선택 ─────────────────────────────────────────
  function selectTemplate(id: TemplateId) {
    if (project.activeTemplate === id) {
      refreshPreview();
      return;
    }
    controlCtx.update(
      { activeTemplate: id },
      L(`‘${TEMPLATES[id].label}’ 템플릿을 열었어요.`, `Opened the ‘${TEMPLATES[id].label}’ template.`),
    );
  }

  // ── 상태 동기화 ─────────────────────────────────────────
  const syncSloganChips = (p: BrandProject) => {
    const suggestions = suggestSlogans({
      name: p.name || L("우리 브랜드", "Our Brand"),
      keywords: p.keywords,
      tone: p.tone,
    });
    const signature = JSON.stringify([suggestions, p.slogan.trim()]);
    if (signature === sloganChipSignature) return;
    sloganChipSignature = signature;
    replaceChildren(
      sloganChips,
      ...suggestions.map((slogan) =>
        h("button", {
          type: "button",
          class: "chip-suggestion",
          text: slogan,
          attrs: {
            "aria-pressed": p.slogan === slogan ? "true" : "false",
            "aria-label": L(`추천 슬로건 ‘${slogan}’ 넣기`, `Use suggested slogan ‘${slogan}’`),
          },
          on: {
            click: () => {
              controlCtx.update(
                { slogan },
                L(`슬로건을 ‘${slogan}’로 넣었어요.`, `Added the slogan ‘${slogan}’.`),
              );
              sloganField.setValue(slogan);
            },
          },
        }),
      ),
    );
    clearSloganBtn.hidden = p.slogan.trim().length === 0;
  };

  const syncControls = (p: BrandProject) => {
    // 헤더
    header.titleEl.textContent = p.name || L("이름 없는 브랜드", "Untitled brand");
    document.title = `${p.name || L("브랜드", "Brand")} · ${L("브랜드 간판 연구소", "Tiny Brand Lab")}`;

    // 이름·슬로건
    nameField.setValue(p.name);
    if (validateCustomName(p.name).ok) nameField.setError(null);
    sloganField.setValue(p.slogan);
    syncSloganChips(p);

    palettePicker.sync(p);

    fontRadios.forEach((input, id) => {
      const checked = p.fontPair === id;
      setChecked(input, checked);
      input.parentElement?.classList.toggle("font-option--active", checked);
    });

    symbolPicker.sync(p);
    layoutGroup.sync(p.layout);
    patternGroup.sync(p.backgroundPattern);
    signAlignGroup.sync(p.signAlign);
    cardAlignGroup.sync(p.signAlign);
    bannerAlignGroup.sync(p.signAlign);
    logoModeGroup.sync(p.logoMode);
    logoBgGroup.sync(p.logoTransparent ? "transparent" : "bg");
    logoSizeGroup.sync(p.logoPngSize);
    menuEditor.sync(p);
    posterEditor.sync(p);
    cardLine1.setValue(p.cardInfo.line1);
    cardLine2.setValue(p.cardInfo.line2);
    storyFields.forEach((handle, key) => handle.setValue(p.story[key]));

    templateOptionSections.forEach((section, id) => {
      section.hidden = id !== p.activeTemplate;
    });
  };

  const syncChrome = (p: BrandProject) => {
    // 탭
    tabButtons.forEach((button, id) => {
      const active = id === p.activeTemplate;
      button.setAttribute("aria-selected", active ? "true" : "false");
      button.setAttribute("tabindex", active ? "0" : "-1");
      button.classList.toggle("template-tab--active", active);
    });
    previewPanel.setAttribute("aria-labelledby", `tab-${p.activeTemplate}`);
    templateTip.textContent = L(...TEMPLATE_TIPS[p.activeTemplate]);
  };

  const syncContrast = (p: BrandProject, settings: Settings) => {
    contrastBanner.sync(p, settings);
    const status = contrastStatus(p);
    contrastBadge.textContent = settings.contrastWarnings
      ? status.label
      : L(`대비 ${status.ratioText}`, `Contrast ${status.ratioText}`);
    contrastBadge.className = settings.contrastWarnings
      ? `contrast-badge ${status.pass ? "contrast-badge--pass" : "contrast-badge--low"}`
      : "contrast-badge";
  };

  const syncSaveStatus = (state: "idle" | "pending" | "saved" | "error") => {
    saveStatusEl.textContent = saveStatusText(state);
    saveStatusEl.dataset.state = state;
  };

  // ── 저장소 구독 ─────────────────────────────────────────
  const handleStoreChange = () => {
    if (cleanupDone) return;
    const state = store.getState();
    const next = state.projects.find((item) => item.id === projectId);
    if (!next) {
      ctx.replaceNavigate("/home");
      return;
    }
    const projectChanged = next !== project;
    const settingsChanged = state.settings !== lastSettings;
    const saveChanged = state.saveState !== lastSaveState;
    project = next;
    lastSettings = state.settings;
    lastSaveState = state.saveState;

    if (saveChanged) syncSaveStatus(state.saveState);
    if (!projectChanged && !settingsChanged) return;

    if (settingsChanged) syncContrast(project, state.settings);
    if (projectChanged) {
      syncControls(project);
      syncChrome(project);
      syncContrast(project, state.settings);
      refreshPreview();
    }
  };

  const unsubscribe = store.subscribe(handleStoreChange);

  // 초기 반영
  syncControls(project);
  syncChrome(project);
  syncContrast(project, lastSettings);
  syncSaveStatus(lastSaveState);
  syncHistoryButtons();
  refreshPreview();
  loadFontsForPair(project.fontPair);

  return () => {
    cleanupDone = true;
    unsubscribe();
    window.removeEventListener("keydown", onHistoryKeydown);
    previewObserver?.disconnect();
    smallScreenQuery?.removeEventListener?.("change", updateMiniVisibility);
    closeBigPreview?.();
    window.cancelAnimationFrame(previewRaf);
    resizeObserver?.disconnect();
    resetPrintArea();
    document.title = L("브랜드 간판 연구소", "Tiny Brand Lab");
  };
}
