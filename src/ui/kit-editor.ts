import { loadFontPair } from "../app/fonts";
import type { AppContext } from "../app/router";
import { FONT_PAIRS } from "../data/fonts";
import { LAYOUT_LABELS, LAYOUTS, PATTERN_LABELS, PATTERNS } from "../domain/brand";
import { contrastRatio, formatRatio } from "../domain/contrast";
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
  MENU_MIN_ITEMS,
  posterEmptyFields,
  TEMPLATE_IDS,
  TEMPLATES,
  type ExportCheck,
  type ExportKind,
} from "../domain/templates";
import {
  josa,
  normalizeWhitespace,
  SLOGAN_MAX,
  sliceChars,
} from "../domain/text";
import type {
  BrandProject,
  FontPairId,
  LayoutId,
  PatternId,
  Settings,
  TemplateId,
} from "../domain/types";
import { exportTemplatePng, pngPixelRatioFor } from "../export/png";
import { printTemplate, resetPrintArea } from "../export/print";
import { exportProjectJson } from "../export/project-json";
import { createScaledPreview, type TemplateRenderResult } from "../render";
import { previewSummary, titleFontStack } from "../render/brand-mark";
import { contrastStatus, createContrastBanner } from "./contrast-banner";
import { filterNameChars, h, replaceChildren, setChecked } from "./dom";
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

const TEMPLATE_TIPS: Record<TemplateId, string> = {
  sign: "가게 앞에 붙이는 가로 간판(1200×400)이에요. PNG는 2배(2400×800)로 저장돼요.",
  logo: "정사각형 로고 카드(1080×1080)예요. 배경을 투명하게 해 PNG로 저장할 수 있어요.",
  menu: "A4 세로 메뉴판이에요. 메뉴 3~8개를 넣고 인쇄(PDF)로 저장해요.",
  poster: "A4 세로 포스터예요. 행사 제목만 꼭 넣으면 나머지는 비워도 돼요.",
  guide: "A4 세로 브랜드 가이드 카드예요. 인쇄(PDF)로만 저장해요.",
};

const TEMPLATE_TAB_ICONS: Record<TemplateId, string> = {
  sign: "▭",
  logo: "◉",
  menu: "☰",
  poster: "✦",
  guide: "▤",
};

function saveStatusText(state: "idle" | "pending" | "saved" | "error"): string {
  switch (state) {
    case "pending":
      return "저장 중…";
    case "error":
      return "저장 실패 — 저장 공간을 확인해 주세요";
    case "saved":
      return "저장됨 ✓";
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
  const saveStatusEl = h("span", {
    class: "save-status",
    attrs: { role: "status", "aria-live": "polite", "data-testid": "save-status" },
  });
  const settingsBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: "설정",
    attrs: { "aria-label": "설정 열기" },
    on: { click: () => openSettingsDialog(store) },
  });
  const header = createHeader({
    backHref: "#/home",
    backLabel: "홈",
    eyebrow: "브랜드 키트",
    title: project.name || "이름 없는 브랜드",
    actions: [saveStatusEl, settingsBtn],
    actionsLabel: "저장 상태와 설정",
  });

  // ── 왼쪽: 템플릿 탭 ─────────────────────────────────────
  const tabButtons = new Map<TemplateId, HTMLButtonElement>();
  const tablist = h("div", {
    class: "template-tabs",
    attrs: { role: "tablist", "aria-label": "템플릿", "aria-orientation": "vertical" },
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
    { class: "kit-rail", attrs: { "aria-label": "템플릿 고르기" } },
    h("h2", { class: "kit-rail__title", text: "템플릿" }),
    tablist,
    templateTip,
  );

  // ── 가운데: 미리보기 ────────────────────────────────────
  const contrastBadge = h("span", { class: "contrast-badge", attrs: { "data-testid": "contrast-badge" } });
  const pngBtn = h("button", {
    type: "button",
    class: "btn btn--primary btn--sm",
    text: "PNG 저장",
    attrs: { "data-testid": "export-png" },
    on: { click: () => void runExport("png") },
  });
  const printBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: "인쇄",
    attrs: { "data-testid": "export-print" },
    on: { click: () => void runExport("print") },
  });
  const previewToolbar = h(
    "div",
    { class: "preview-toolbar" },
    contrastBadge,
    h("div", { class: "preview-toolbar__actions" }, pngBtn, printBtn),
  );
  const contrastBanner = createContrastBanner({ fix: (issue) => fixContrast(issue) });
  const stageHost = h("div", { class: "preview-stage-host", attrs: { "data-testid": "preview-stage-host" } });
  const notesEl = h("ul", { class: "preview-notes", attrs: { "aria-label": "미리보기 안내" } });
  const previewPanel = h(
    "section",
    {
      class: "preview-panel",
      id: "preview-panel",
      attrs: { role: "tabpanel", "aria-labelledby": `tab-${project.activeTemplate}` },
    },
    previewToolbar,
    contrastBanner.el,
    stageHost,
    notesEl,
  );

  // ── 오른쪽: 브랜드 설정 패널 ────────────────────────────
  const controlCtx: KitControlContext = {
    getProject: () => store.getState().projects.find((item) => item.id === projectId) ?? project,
    update: (patch, announceText) => {
      const updated = store.updateProject(projectId, patch);
      if (updated && announceText) announce(announceText);
    },
    announce,
  };

  // 1) 이름
  let nameField!: TextFieldHandle;
  nameField = createTextField({
    id: "kit-name",
    label: "브랜드 이름",
    value: project.name,
    maxLength: 12,
    showCount: true,
    hint: "2~12자, 한글·영문·숫자·공백. 바꾸면 모든 템플릿에 바로 반영돼요.",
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
    text: "후보 이름 다시 보기",
    on: { click: () => openNamePicker() },
  });

  // 2) 슬로건
  let sloganField!: TextFieldHandle;
  sloganField = createTextField({
    id: "kit-slogan",
    label: "슬로건 (선택)",
    value: project.slogan,
    maxLength: SLOGAN_MAX,
    placeholder: "예: 한입, 구름처럼 가벼운 팝콘",
    showCount: true,
    hint: "아래 추천 문구를 누르거나 직접 적어요. 30자까지.",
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
    attrs: { role: "group", "aria-label": "추천 슬로건" },
  });
  let sloganChipSignature = "";
  const clearSloganBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--xs",
    text: "슬로건 비우기",
    on: {
      click: () => {
        controlCtx.update({ slogan: "" }, "슬로건을 비웠어요.");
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
    if (sample) sample.style.fontFamily = titleFontStack(id);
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
          controlCtx.update({ fontPair: pair.id }, `‘${pair.name}’ 폰트를 골랐어요.`);
          loadFontsForPair(pair.id, true);
        },
      },
    });
    fontRadios.set(pair.id, input);
    const sample = h("span", {
      class: "font-option__sample",
      text: "구름팝 간판",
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
    if (showLoading) fontStatus.textContent = "폰트를 불러오는 중…";
    void loadFontPair(pair).then((ok) => {
      if (cleanupDone) return;
      if (ok) {
        fontStatus.textContent = "";
        sampleLoadedPairs.add(pair);
        applyFontSample(pair);
        refreshPreview();
      } else {
        fontStatus.textContent = "폰트를 불러오지 못해 기본 글꼴로 보여요. 인터넷 연결을 확인한 뒤 다시 열어 보세요.";
        refreshPreview();
      }
    });
  };

  // 5) 심볼
  const symbolPicker = createSymbolPicker(controlCtx);

  // 6) 배치·패턴
  const layoutGroup = createSegmented<LayoutId>({
    name: "kit-layout",
    label: "워드마크 배치",
    options: LAYOUTS.map((value) => ({ value, label: LAYOUT_LABELS[value] })),
    onChange: (value) => controlCtx.update({ layout: value }),
  });
  const patternGroup = createSegmented<PatternId>({
    name: "kit-pattern",
    label: "배경 패턴",
    options: PATTERNS.map((value) => ({ value, label: PATTERN_LABELS[value] })),
    onChange: (value) => controlCtx.update({ backgroundPattern: value }),
  });

  // 7) 템플릿별 설정
  const signAlignGroup = createSegmented<BrandProject["signAlign"]>({
    name: "kit-sign-align",
    label: "간판 정렬",
    options: [
      { value: "left", label: "좌측 정렬" },
      { value: "center", label: "중앙 정렬" },
    ],
    onChange: (value) => controlCtx.update({ signAlign: value }),
  });
  const signOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "sign" } },
    h("h2", { class: "kit-section__title", text: "간판 설정" }),
    signAlignGroup.el,
  );

  const logoModeGroup = createSegmented<BrandProject["logoMode"]>({
    name: "kit-logo-mode",
    label: "로고 구성",
    options: [
      { value: "full", label: "심볼 + 이름" },
      { value: "symbolOnly", label: "심볼만" },
    ],
    onChange: (value) => controlCtx.update({ logoMode: value }),
  });
  const logoBgGroup = createSegmented<"bg" | "transparent">({
    name: "kit-logo-bg",
    label: "로고 배경",
    options: [
      { value: "bg", label: "배경 있음" },
      { value: "transparent", label: "투명 (PNG)" },
    ],
    onChange: (value) => controlCtx.update({ logoTransparent: value === "transparent" }),
  });
  const logoSizeGroup = createSegmented<"1080" | "2048">({
    name: "kit-logo-size",
    label: "로고 PNG 크기",
    options: [
      { value: "1080", label: "1080×1080" },
      { value: "2048", label: "2048×2048" },
    ],
    onChange: (value) => controlCtx.update({ logoPngSize: value }),
  });
  const logoOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "logo" } },
    h("h2", { class: "kit-section__title", text: "로고 카드 설정" }),
    logoModeGroup.el,
    logoBgGroup.el,
    logoSizeGroup.el,
    h("p", { class: "field__hint", text: "‘투명 (PNG)’은 로고 카드 PNG 저장에만 반영돼요. 미리보기의 체크무늬는 투명을 뜻해요." }),
  );

  const menuEditor = createMenuEditor(controlCtx);
  const menuOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "menu" } },
    h("h2", { class: "kit-section__title", text: "메뉴판 설정" }),
    menuEditor.el,
  );

  const posterEditor = createPosterEditor(controlCtx);
  const posterOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "poster" } },
    h("h2", { class: "kit-section__title", text: "포스터 설정" }),
    posterEditor.el,
  );

  const guidePrintBtn = h("button", {
    type: "button",
    class: "btn btn--primary btn--sm btn-pulse",
    text: "브랜드 가이드 인쇄",
    attrs: { "data-testid": "print-guide-panel" },
    on: { click: () => void printGuideFromPanel() },
  });
  const guideOptions = h(
    "section",
    { class: "kit-section kit-section--template", attrs: { "data-template-options": "guide" } },
    h("h2", { class: "kit-section__title", text: "브랜드 가이드 카드" }),
    h("p", {
      class: "field__hint",
      text: "로고 가로형·세로형, 팔레트 5색과 hex 코드, 폰트 견본, 슬로건, 사용 팁 3가지, 라이선스와 상표 확인 안내가 A4 한 장에 담겨요.",
    }),
    h("div", { class: "kit-inline-actions" }, guidePrintBtn),
  );

  const exportJsonBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: "JSON 내보내기",
    attrs: { "data-testid": "export-json" },
    on: {
      click: () => {
        try {
          const result = exportProjectJson(controlCtx.getProject());
          showToast(`프로젝트 JSON을 저장했어요. (${result.filename})`, { tone: "success" });
          announce(`프로젝트 JSON을 저장했어요. 파일 이름은 ${result.filename}이에요.`);
        } catch (error) {
          console.error(error);
          showToast("JSON 파일을 만들지 못했어요.", { tone: "error" });
        }
      },
    },
  });
  const fileSection = h(
    "section",
    { class: "kit-section" },
    h("h2", { class: "kit-section__title", text: "프로젝트 파일" }),
    h("p", {
      class: "field__hint",
      text: "브랜드 키트를 JSON 파일로 내보내 다른 기기에서 가져올 수 있어요. 홈 아래 ‘JSON 가져오기’로 불러와요.",
    }),
    h("div", { class: "kit-inline-actions" }, exportJsonBtn),
  );

  const templateOptionSections = new Map<TemplateId, HTMLElement>([
    ["sign", signOptions],
    ["logo", logoOptions],
    ["menu", menuOptions],
    ["poster", posterOptions],
    ["guide", guideOptions],
  ]);

  const panel = h(
    "aside",
    { class: "kit-panel", attrs: { "aria-label": "브랜드 설정" } },
    h("h2", { class: "kit-panel__title", text: "브랜드 설정" }),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: "이름" }),
      nameField.wrap,
      h("div", { class: "kit-inline-actions" }, namePickerBtn),
    ),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: "슬로건" }),
      sloganField.wrap,
      sloganChips,
      h("div", { class: "kit-inline-actions", id: "clear-slogan-slot" }, clearSloganBtn),
    ),
    h("section", { class: "kit-section" }, h("h2", { class: "kit-section__title", text: "팔레트" }), palettePicker.el),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: "폰트" }),
      h(
        "div",
        { class: "font-options", attrs: { role: "radiogroup", "aria-label": "폰트 페어 4종 (OFL)" } },
        fontOptions,
      ),
      fontStatus,
      h("p", { class: "field__hint", text: "폰트 4종은 모두 OFL 라이선스라 수업·상업 인쇄물에 자유롭게 쓸 수 있어요." }),
    ),
    h("section", { class: "kit-section" }, h("h2", { class: "kit-section__title", text: "심볼" }), symbolPicker.el),
    h(
      "section",
      { class: "kit-section" },
      h("h2", { class: "kit-section__title", text: "배치와 패턴" }),
      layoutGroup.el,
      patternGroup.el,
    ),
    fileSection,
    ...TEMPLATE_IDS.map((id) => templateOptionSections.get(id) as HTMLElement),
  );

  const kitLayout = h(
    "main",
    { id: "main", class: "kit", tabindex: -1 },
    h("div", { class: "kit__layout" }, rail, previewPanel, panel),
  );
  const screen = h("div", { class: "screen screen--kit" }, header.el, kitLayout, announceEl);
  replaceChildren(root, screen);
  document.title = `${project.name || "브랜드"} · 브랜드 간판 연구소`;

  // ── 미리보기 렌더·스케일 ────────────────────────────────
  let currentPreview: { stage: HTMLElement; scaler: HTMLElement; result: TemplateRenderResult } | null = null;
  let overflowWarnings: string[] = [];

  const applyScale = () => {
    if (!currentPreview) return;
    const meta = TEMPLATES[project.activeTemplate];
    const hostWidth = stageHost.clientWidth;
    if (hostWidth <= 0) return;
    const scale = hostWidth / meta.width;
    currentPreview.scaler.style.transform = `scale(${scale})`;
    currentPreview.stage.style.aspectRatio = `${meta.width} / ${meta.height}`;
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
      applyScale();
      updateNotes();
      updateExportButtons();
    });
  };

  // ── 내보내기 상태·안내 ──────────────────────────────────
  const templateSettings = (): Settings => store.getState().settings;

  const setExportingState = () => {
    pngBtn.textContent = exporting && exportingKind === "png" ? "PNG 만드는 중…" : "PNG 저장";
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
      notes.push(h("li", { class: "preview-note preview-note--warn", text: `메뉴를 ${MENU_MIN_ITEMS}개 이상 채워야 메뉴판을 저장·인쇄할 수 있어요.` }));
    } else {
      const reason = pngCheck && !pngCheck.ok ? pngCheck.reason : printCheck && !printCheck.ok ? printCheck.reason : undefined;
      if (reason) {
        notes.push(h("li", { class: "preview-note preview-note--warn", text: reason }));
      }
    }
    if (template === "poster" && project.poster.eventTitle.trim().length > 0) {
      const empty = posterEmptyFields(project);
      if (empty.length > 0) {
        notes.push(h("li", { class: "preview-note", text: `비어 있어서 빠지는 항목: ${empty.join(", ")}` }));
      }
    }
    if (template === "logo" && project.logoTransparent) {
      notes.push(h("li", { class: "preview-note", text: "배경이 투명한 PNG로 저장돼요." }));
    }
    const pngRatio = pngPixelRatioFor(project, template);
    if (pngRatio !== null) {
      const width = Math.round(meta.width * pngRatio);
      const height = Math.round(meta.height * pngRatio);
      notes.push(h("li", { class: "preview-note preview-note--info", text: `PNG ${width}×${height}px` }));
    }
    if (meta.printable) {
      notes.push(h("li", { class: "preview-note preview-note--info", text: "인쇄: A4 세로 1장 (인쇄 창에서 ‘PDF로 저장’ 선택)" }));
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
      `‘고치기’로 ${label}을 바꿨어요. 대비가 ${ratioText}${josa(ratioText, "이/가")} 되었어요.`,
    );
    showToast(`대비를 ${ratioText}로 맞췄어요.`, { tone: "success" });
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
        title: "아직 저장할 수 없어요",
        message: check.reason ?? "잠시 뒤 다시 시도해 주세요.",
        okLabel: "확인",
      });
      return;
    }
    if (check.notices.length > 0) {
      const proceed = await confirmDialog({
        title: "비어 있는 항목이 있어요",
        message: check.notices.join(" "),
        confirmLabel: "이대로 계속",
        cancelLabel: "돌아가기",
      });
      if (!proceed) return;
    }
    if (check.needsContrastConfirm) {
      const tokens = effectiveTokens(current);
      const textIssue = paletteWarnings(tokens).find((item) => item.token === "text" && item.low);
      const ratioText = formatRatio(textIssue?.ratio ?? contrastRatio(tokens.text, tokens.background));
      const proceed = await confirmDialog({
        title: "대비가 낮아요",
        message: `글자색과 배경색의 대비가 ${ratioText}로 기준 4.5:1보다 낮아요. 이대로 저장하면 읽기 어려울 수 있어요. 계속할까요?`,
        confirmLabel: "이대로 저장",
        cancelLabel: "돌아가기",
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
        showToast(`PNG를 저장했어요. (${result.filename})`, { tone: "success" });
        announce(`PNG를 저장했어요. 파일 이름은 ${result.filename}이에요.`);
      } catch (error) {
        console.error(error);
        await alertDialog({
          title: "PNG를 만들지 못했어요",
          message: "이미지를 만들지 못했어요. 다시 시도하거나 인쇄로 저장해 주세요.",
          okLabel: "확인",
        });
      } finally {
        exporting = false;
        exportingKind = null;
        if (!cleanupDone) updateExportButtons();
      }
    } else {
      try {
        await printTemplate(latest, template);
        announce("인쇄 창을 열었어요. PDF로 저장하려면 인쇄 대상을 ‘PDF로 저장’으로 골라 주세요.");
      } catch (error) {
        console.error(error);
        await alertDialog({
          title: "인쇄를 열지 못했어요",
          message: "인쇄 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.",
          okLabel: "확인",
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
      title: "이름 후보 다시 보기",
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
                  text: "이 이름 쓰기",
                  attrs: { "aria-label": `${candidate.name} 이름으로 정하기` },
                  on: { click: () => pickName(candidate.name) },
                }),
              ),
            ),
          );
          if (pickerVariant) pickerVariant.textContent = `변형 ${variant + 1} / ${MAX_VARIANT + 1}`;
          if (pickerNext) pickerNext.disabled = variant >= MAX_VARIANT;
          if (announceChange && pickerLive) {
            pickerLive.textContent = `새 이름 후보 5개를 만들었어요. (변형 ${variant + 1})`;
          }
        };
        pickName = (name: string) => {
          controlCtx.update({ name, nameSource: "generated" }, `이름을 ‘${name}’으로 정했어요.`);
          close();
        };
        pickerList = h("div", { class: "name-picker__list" });
        pickerVariant = h("span", { class: "names-variant" });
        pickerLive = h("p", { class: "sr-only", attrs: { "aria-live": "polite" } });
        pickerNext = h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: "다른 느낌 보기 ↻",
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
          h("p", { class: "field__hint", text: "지금 키워드와 분위기로 만든 후보예요. 하나를 고르면 브랜드 이름이 바뀌어요." }),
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
      buttons: [{ label: "닫기", variant: "ghost" }],
    });
  }

  // ── 템플릿 선택 ─────────────────────────────────────────
  function selectTemplate(id: TemplateId) {
    if (project.activeTemplate === id) {
      refreshPreview();
      return;
    }
    controlCtx.update({ activeTemplate: id }, `‘${TEMPLATES[id].label}’ 템플릿을 열었어요.`);
  }

  // ── 상태 동기화 ─────────────────────────────────────────
  const syncSloganChips = (p: BrandProject) => {
    const suggestions = suggestSlogans({ name: p.name || "우리 브랜드", keywords: p.keywords, tone: p.tone });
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
            "aria-label": `추천 슬로건 ‘${slogan}’ 넣기`,
          },
          on: {
            click: () => {
              controlCtx.update({ slogan }, `슬로건을 ‘${slogan}’로 넣었어요.`);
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
    header.titleEl.textContent = p.name || "이름 없는 브랜드";
    document.title = `${p.name || "브랜드"} · 브랜드 간판 연구소`;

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
    logoModeGroup.sync(p.logoMode);
    logoBgGroup.sync(p.logoTransparent ? "transparent" : "bg");
    logoSizeGroup.sync(p.logoPngSize);
    menuEditor.sync(p);
    posterEditor.sync(p);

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
    templateTip.textContent = TEMPLATE_TIPS[p.activeTemplate];
  };

  const syncContrast = (p: BrandProject, settings: Settings) => {
    contrastBanner.sync(p, settings);
    const status = contrastStatus(p);
    contrastBadge.textContent = settings.contrastWarnings ? status.label : `대비 ${status.ratioText}`;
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
  refreshPreview();
  loadFontsForPair(project.fontPair);

  return () => {
    cleanupDone = true;
    unsubscribe();
    window.cancelAnimationFrame(previewRaf);
    resizeObserver?.disconnect();
    resetPrintArea();
    document.title = "브랜드 간판 연구소";
  };
}
