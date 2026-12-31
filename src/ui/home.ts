import type { AppContext } from "../app/router";
import { TONE_LABELS } from "../data/naming";
import {
  createEmptyDraft,
  MAX_PROJECTS,
  USE_CASE_LABELS,
} from "../domain/brand";
import { getPaletteById } from "../domain/palette";
import { TEMPLATE_IDS, TEMPLATES } from "../domain/templates";
import { josa } from "../domain/text";
import type { BrandProject, TemplateId } from "../domain/types";
import {
  exportBackupJson,
  parseBackupJson,
  parseProjectJson,
  PROJECT_JSON_MAX_BYTES,
} from "../export/project-json";
import { L, locale } from "../i18n/lang";
import { renderBrandThumbnail } from "../render/brand-mark";
import { append, h, replaceChildren } from "./dom";
import { openHelpDialog } from "./guide";
import { createHeader } from "./header";
import { openCompareBoard } from "./compare-board";
import { openLicensesDialog } from "./licenses";
import { alertDialog, confirmDialog } from "./modal";
import { openRenameDialog } from "./rename-dialog";
import { openSettingsDialog } from "./settings";
import { openTeacherGuideDialog } from "./teacher-guide";
import { showToast } from "./toast";
import { openUpdateHistoryDialog } from "./update-history";

function formatUpdatedAt(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(locale(), {
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

function paletteNameFor(project: BrandProject): string {
  const preset = getPaletteById(project.paletteId);
  return preset ? preset.name : L("내가 만든 팔레트", "Custom palette");
}

export function mountHome(root: HTMLElement, ctx: AppContext): () => void {
  const { store } = ctx;
  const screen = h("div", { class: "screen screen--home" });

  const settingsBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("설정", "Settings"),
    attrs: { "aria-label": L("설정 열기", "Open settings") },
    on: { click: () => openSettingsDialog(store) },
  });
  const helpBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("도움말", "Help"),
    attrs: { "aria-label": L("도움말 열기", "Open help") },
    on: { click: () => openHelpDialog() },
  });
  const header = createHeader({
    title: L("브랜드 간판 연구소", "Tiny Brand Lab"),
    actions: [settingsBtn, helpBtn],
    actionsLabel: L("홈 도구", "Home tools"),
  });

  const startNewBrand = () => {
    // 새 브랜드는 빈 초안으로 시작한다 (이전에 만들다 만 초안은 덮어쓴다)
    store.saveDraft(createEmptyDraft());
    ctx.navigate("/setup");
  };

  // ── JSON 가져오기 ───────────────────────────────────────
  const importInput = h("input", {
    type: "file",
    id: "import-json-input",
    class: "sr-only",
    accept: ".json,application/json",
    attrs: { tabindex: "-1", "aria-hidden": "true" },
    on: { change: () => void handleImportFile() },
  });

  const handleImportFile = async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    if (file.size > PROJECT_JSON_MAX_BYTES) {
      await alertDialog({
        title: L("가져오지 못했어요", "Couldn't import"),
        message: L(
          "파일이 너무 커요. 1MB 이하의 브랜드 JSON만 가져올 수 있어요.",
          "The file is too large. Only brand JSON up to 1MB can be imported.",
        ),
        okLabel: L("확인", "OK"),
      });
      importInput.value = "";
      return;
    }
    let text = "";
    try {
      text = await file.text();
    } catch {
      await alertDialog({
        title: L("가져오지 못했어요", "Couldn't import"),
        message: L("파일을 읽지 못했어요. 다시 시도해 주세요.", "Couldn't read the file. Please try again."),
        okLabel: L("확인", "OK"),
      });
      importInput.value = "";
      return;
    }
    const parsed = parseProjectJson(text);
    if (!parsed.ok) {
      await alertDialog({ title: L("가져오지 못했어요", "Couldn't import"), message: parsed.reason, okLabel: L("확인", "OK") });
      importInput.value = "";
      return;
    }
    const proceed = await confirmDialog({
      title: L("브랜드를 가져올까요?", "Import this brand?"),
      message: L(
        `‘${parsed.project.name}’ 브랜드를 이 기기에 새 브랜드로 추가해요. 지금 저장된 브랜드는 그대로 남아요.`,
        `Add ‘${parsed.project.name}’ as a new brand on this device. Your saved brands stay as they are.`,
      ),
      confirmLabel: L("가져오기", "Import"),
      cancelLabel: L("취소", "Cancel"),
    });
    importInput.value = "";
    if (!proceed) return;

    let result = store.addImportedProject(parsed.project);
    if (!result.ok) {
      const oldest = result.oldest;
      const replace = await confirmDialog({
        title: L("브랜드가 이미 10개예요", "You already have 10 brands"),
        message: L(
          `가장 오래전에 수정한 ‘${oldest.name}’${josa(oldest.name, "을/를")} 삭제하고 가져온 브랜드를 추가할까요?`,
          `Delete the oldest brand ‘${oldest.name}’ and add the imported brand?`,
        ),
        confirmLabel: L("삭제하고 가져오기", "Delete and import"),
        danger: true,
      });
      if (!replace) return;
      result = store.addImportedProject(parsed.project, { replaceOldest: true });
    }
    if (result.ok) {
      showToast(L(`‘${result.project.name}’ 브랜드를 가져왔어요.`, `Imported ‘${result.project.name}’.`), { tone: "success" });
      ctx.navigate(`/kit/${encodeURIComponent(result.project.id)}`);
    } else {
      showToast(L("브랜드를 가져오지 못했어요.", "Couldn't import the brand."), { tone: "error" });
    }
  };

  // ── 전체 백업 내보내기·가져오기 ──────────────────────────
  const backupInput = h("input", {
    type: "file",
    id: "import-backup-input",
    class: "sr-only",
    accept: ".json,application/json",
    attrs: { tabindex: "-1", "aria-hidden": "true" },
    on: { change: () => void handleImportBackup() },
  });

  const handleExportBackup = () => {
    const projects = store.getState().projects;
    if (projects.length === 0) {
      showToast(L("내보낼 브랜드가 없어요.", "There are no brands to export."));
      return;
    }
    try {
      const result = exportBackupJson(projects);
      showToast(
        L(
          `브랜드 ${result.count}개를 백업했어요. (${result.filename})`,
          `Backed up ${result.count} ${result.count === 1 ? "brand" : "brands"}. (${result.filename})`,
        ),
        { tone: "success" },
      );
    } catch (error) {
      console.error(error);
      showToast(L("백업 파일을 만들지 못했어요.", "Couldn't create the backup file."), { tone: "error" });
    }
  };

  const handleImportBackup = async () => {
    const file = backupInput.files?.[0];
    if (!file) return;
    backupInput.value = "";
    if (file.size > PROJECT_JSON_MAX_BYTES) {
      await alertDialog({
        title: L("가져오지 못했어요", "Couldn't import"),
        message: L(
          "파일이 너무 커요. 1MB 이하의 백업 JSON만 가져올 수 있어요.",
          "The file is too large. Only backup JSON up to 1MB can be imported.",
        ),
        okLabel: L("확인", "OK"),
      });
      return;
    }
    let text = "";
    try {
      text = await file.text();
    } catch {
      await alertDialog({
        title: L("가져오지 못했어요", "Couldn't import"),
        message: L("파일을 읽지 못했어요. 다시 시도해 주세요.", "Couldn't read the file. Please try again."),
        okLabel: L("확인", "OK"),
      });
      return;
    }
    const parsed = parseBackupJson(text);
    if (!parsed.ok) {
      await alertDialog({ title: L("가져오지 못했어요", "Couldn't import"), message: parsed.reason, okLabel: L("확인", "OK") });
      return;
    }
    const existing = store.getState().projects.length;
    const proceed = await confirmDialog({
      title: L("백업으로 바꿀까요?", "Replace with this backup?"),
      message: L(
        `백업에 든 브랜드 ${parsed.projects.length}개로 이 기기의 브랜드 ${existing}개를 바꿔요. 지금 브랜드는 지워지고 되돌릴 수 없어요.`,
        `Replace the ${existing} brands on this device with the ${parsed.projects.length} brands in the backup. Current brands will be deleted and can't be recovered.`,
      ),
      confirmLabel: L("백업으로 바꾸기", "Replace with backup"),
      cancelLabel: L("취소", "Cancel"),
      danger: true,
    });
    if (!proceed) return;
    const replaced = store.replaceAllProjects(parsed.projects);
    showToast(
      L(
        `브랜드 ${replaced.length}개를 가져왔어요.`,
        `Imported ${replaced.length} ${replaced.length === 1 ? "brand" : "brands"}.`,
      ),
      { tone: "success" },
    );
  };

  const loadNoticeSlot = h("div", { class: "home__notice-slot" });
  const limitSlot = h("div", { class: "home__limit-slot" });
  const projectsSlot = h("div", { class: "brand-grid-slot" });
  const countEl = h("span", { class: "section-count", text: `(0 / ${MAX_PROJECTS})` });
  const recentSlot = h("div", { class: "recent-slot" });
  const recentSection = h(
    "section",
    { class: "home-section", attrs: { "aria-labelledby": "recent-heading" } },
    h(
      "div",
      { class: "section-head" },
      h("h2", { id: "recent-heading", class: "section-title", text: L("최근 템플릿", "Recent templates") }),
      h("p", {
        class: "section-sub",
        text: L("마지막으로 편집한 브랜드의 템플릿을 바로 열어요.", "Open a template for the brand you edited last."),
      }),
    ),
    recentSlot,
  );

  const main = h(
    "main",
    { id: "main", class: "home", tabindex: -1 },
    // ── 히어로 ────────────────────────────────────────────
    h(
      "section",
      { class: "home-hero", attrs: { "aria-labelledby": "hero-title" } },
      h("p", {
        class: "home-hero__kicker",
        text: L(
          "미술 · 창작 체험 · 진로(창업) 수업용 브랜딩 스튜디오",
          "Branding studio for art, creative workshop, and entrepreneurship classes",
        ),
      }),
      h("h2", {
        id: "hero-title",
        class: "home-hero__title",
        text: L("우리 가게의 이름과 간판을 30분 안에 만들어요", "Create your shop's name and signage in 30 minutes"),
      }),
      h("p", {
        class: "home-hero__desc",
        text: L(
          "키워드와 분위기를 고르면 이름 후보가 나오고, 팔레트·폰트·심볼로 간판·로고 카드·메뉴판·포스터·브랜드 가이드 카드를 완성해요. AI나 서버 없이 브라우저 안에서만 동작해요.",
          "Choose keywords and a mood to get name ideas, then finish signs, logo cards, menus, posters, and brand guide cards with palettes, fonts, and symbols. Runs entirely in your browser, with no AI or server.",
        ),
      }),
      h("div", { class: "home-hero__actions" },
        h("button", {
          type: "button",
          class: "btn btn--primary btn--lg btn-pulse",
          text: L("＋ 새 브랜드 만들기", "＋ New brand"),
          attrs: { "data-testid": "new-brand" },
          on: { click: startNewBrand },
        }),
      ),
      h(
        "div",
        { class: "home-hero__badges", attrs: { "aria-label": L("이 앱의 특징", "App features") } },
        h("span", { class: "pill", text: L("이름 후보 5개", "5 name ideas") }),
        h("span", { class: "pill", text: L("팔레트 24종", "24 palettes") }),
        h("span", { class: "pill", text: L("OFL 폰트 6종", "6 OFL fonts") }),
        h("span", { class: "pill", text: L("심볼 48종", "48 symbols") }),
        h("span", { class: "pill", text: L("템플릿 8종", "8 templates") }),
        h("span", { class: "pill", text: L("오프라인 동작", "Works offline") }),
      ),
    ),
    loadNoticeSlot,
    // ── 내 브랜드 ─────────────────────────────────────────
    h(
      "section",
      { class: "home-section", attrs: { "aria-labelledby": "brands-heading" } },
      h(
        "div",
        { class: "section-head" },
        h("h2", { id: "brands-heading", class: "section-title" }, L("내 브랜드 ", "My brands "), countEl),
        h("p", {
          class: "section-sub",
          text: L(
            `이 기기에만 저장되고 최대 ${MAX_PROJECTS}개까지 만들 수 있어요.`,
            `Saved only on this device, up to ${MAX_PROJECTS} brands.`,
          ),
        }),
      ),
      limitSlot,
      projectsSlot,
    ),
    recentSection,
    // ── 브랜드 가이드 카드 안내 ───────────────────────────
    h(
      "section",
      { class: "home-section", attrs: { "aria-labelledby": "guide-heading" } },
      h(
        "div",
        { class: "guide-teaser" },
        h(
          "div",
          { class: "guide-teaser__text" },
          h("p", { class: "guide-teaser__kicker", text: L("브랜드 가이드 카드", "Brand guide card") }),
          h("h2", {
            id: "guide-heading",
            class: "guide-teaser__title",
            text: L("만든 브랜드를 한 장의 안내 카드로 정리해요", "Wrap up your brand on a single guide card"),
          }),
          h("p", {
            class: "guide-teaser__desc",
            text: L(
              "로고 가로형·세로형, 팔레트 5색과 hex 코드, 폰트 이름과 견본, 슬로건, 사용 팁 3가지, 라이선스와 상표 확인 안내가 A4 한 장에 담겨요. 모둠 발표 자료나 창업 수업 과제로 그대로 인쇄할 수 있어요.",
              "Horizontal and vertical logos, 5 palette colors with hex codes, font names and samples, slogan, 3 usage tips, and license and trademark notes—all on one A4 page. Print it as-is for group presentations or entrepreneurship assignments.",
            ),
          }),
          h(
            "ul",
            { class: "guide-teaser__list" },
            h("li", { text: L("A4 세로 1장 인쇄(PDF 저장)", "Prints on 1 A4 portrait page (save as PDF)") }),
            h("li", {
              text: L(
                "팔레트 이름 대신 hex 코드와 대비 통과 여부 표시",
                "Shows hex codes and contrast pass/fail instead of palette names",
              ),
            }),
            h("li", {
              text: L(
                "폰트 라이선스(OFL)와 상표 확인 안내 포함",
                "Includes font license (OFL) and trademark check notes",
              ),
            }),
          ),
        ),
        h("div", { class: "guide-teaser__preview", attrs: { "aria-hidden": "true" } },
          h("div", { class: "guide-paper" },
            h("div", { class: "guide-paper__bar" }),
            h("div", { class: "guide-paper__title", text: L("구름팝 · 브랜드 가이드", "Cloudpop · Brand Guide") }),
            h("div", { class: "guide-paper__swatches" },
              ["#f4a261", "#e76f51", "#2a7f74", "#fff6e0", "#3a2a1a"].map((color) =>
                h("span", { style: { background: color } }),
              ),
            ),
            h("div", { class: "guide-paper__line" }),
            h("div", { class: "guide-paper__line guide-paper__line--short" }),
            h("div", { class: "guide-paper__line guide-paper__line--short" }),
          ),
        ),
      ),
    ),
    // ── 상표 안내 ─────────────────────────────────────────
    h(
      "section",
      { class: "home-section", attrs: { "aria-label": L("이름 사용 안내", "Name usage notes") } },
      h(
        "div",
        { class: "callout callout--warn notice-trademark" },
        h("p", {
          text: L(
            "이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요.",
            "Name ideas are for inspiration only. Before using one, check official trademark search and business-name/domain duplicates.",
          ),
        }),
        h("p", {
          text: L(
            "유명 브랜드·캐릭터를 닮은 이름과 로고는 모방이 될 수 있어요. 앱은 일부 유명 상표와 쓸 수 없는 표현만 자동으로 거르며, 모든 상표를 확인하지는 않아요.",
            "Names and logos that resemble famous brands or characters may be imitation. The app only filters some famous trademarks and restricted phrases automatically; it does not check every trademark.",
          ),
        }),
      ),
    ),
    // ── 푸터 ──────────────────────────────────────────────
    h(
      "footer",
      { class: "home-footer" },
      h(
        "div",
        { class: "home-footer__actions" },
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: L("업데이트 내역", "Update history"), on: { click: () => openUpdateHistoryDialog() } }),
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: L("교사 가이드", "Teacher guide"), attrs: { "data-testid": "teacher-guide" }, on: { click: () => openTeacherGuideDialog() } }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("모둠 비교 보드", "Group compare board"),
          attrs: { "data-testid": "compare-board" },
          on: { click: () => openCompareBoard(store) },
        }),
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: L("도움말", "Help"), on: { click: () => openHelpDialog() } }),
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: L("라이선스", "Licenses"), on: { click: () => openLicensesDialog() } }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("브랜드 JSON 가져오기", "Import brand JSON"),
          attrs: { "data-testid": "import-json" },
          on: {
            click: () => {
              importInput.value = "";
              importInput.click();
            },
          },
        }),
        importInput,
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("전체 내보내기", "Export all"),
          attrs: { "data-testid": "export-backup" },
          on: { click: handleExportBackup },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("전체 가져오기", "Import all"),
          attrs: { "data-testid": "import-backup" },
          on: {
            click: () => {
              backupInput.value = "";
              backupInput.click();
            },
          },
        }),
        backupInput,
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm btn--danger-text",
          text: L("전체 삭제", "Clear all"),
          attrs: { "data-testid": "clear-all" },
          on: { click: () => handleClearAll() },
        }),
      ),
      h("p", {
        class: "home-footer__note",
        text: L(
          "브랜드 간판 연구소 · 모든 데이터는 이 브라우저에만 저장돼요 · 폰트 OFL, 아이콘·패턴·팔레트 자체 제작",
          "Tiny Brand Lab · All data is stored only in this browser · OFL fonts, icons, patterns, and palettes made in-house",
        ),
      }),
    ),
  );

  const handleClearAll = async () => {
    const count = store.getState().projects.length;
    if (count === 0 && !store.getState().draft) {
      showToast(L("지울 내용이 없어요.", "Nothing to clear."));
      return;
    }
    const ok = await confirmDialog({
      title: L("전체 삭제할까요?", "Clear everything?"),
      message: L(
        `저장한 브랜드 ${count}개와 작성 중인 내용을 모두 지워요. 되돌릴 수 없어요.`,
        `Delete all ${count} saved brands and any work in progress. This can't be undone.`,
      ),
      confirmLabel: L("전체 삭제", "Clear all"),
      danger: true,
    });
    if (!ok) return;
    store.clearAllProjects();
    showToast(L("저장한 브랜드를 모두 지웠어요.", "Cleared all saved brands."), { tone: "success" });
  };

  // ── 프로젝트 카드 ───────────────────────────────────────
  const handleDelete = async (project: BrandProject) => {
    const ok = await confirmDialog({
      title: L("브랜드를 삭제할까요?", "Delete this brand?"),
      message: L(
        `‘${project.name}’${josa(project.name, "을/를")} 삭제하면 되돌릴 수 없어요.`,
        `Deleting ‘${project.name}’ can't be undone.`,
      ),
      confirmLabel: L("삭제", "Delete"),
      danger: true,
    });
    if (!ok) return;
    store.deleteProject(project.id);
    showToast(L(`‘${project.name}’${josa(project.name, "을/를")} 삭제했어요.`, `Deleted ‘${project.name}’.`));
  };

  const handleDuplicate = (project: BrandProject) => {
    const attempt = store.duplicateProject(project.id);
    if (attempt.ok) {
      showToast(
        L(`‘${attempt.project.name}’${josa(attempt.project.name, "을/를")} 만들었어요.`, `Duplicated ‘${attempt.project.name}’.`),
        { tone: "success" },
      );
      return;
    }
    if (attempt.reason === "missing") {
      showToast(L("복제할 브랜드를 찾지 못했어요.", "Couldn't find the brand to duplicate."), { tone: "error" });
      return;
    }
    const oldest = attempt.oldest;
    void confirmDialog({
      title: L("브랜드가 이미 10개예요", "You already have 10 brands"),
      message: L(
        `가장 오래전에 수정한 ‘${oldest.name}’${josa(oldest.name, "을/를")} 삭제하고 ‘${project.name}’ 브랜드를 복제할까요?`,
        `Delete the oldest brand ‘${oldest.name}’ and duplicate ‘${project.name}’?`,
      ),
      confirmLabel: L("삭제하고 복제", "Delete and duplicate"),
      danger: true,
    }).then((confirmed) => {
      if (!confirmed) return;
      const forced = store.duplicateProject(project.id, { replaceOldest: true });
      if (forced.ok) {
        showToast(
          L(`‘${forced.project.name}’${josa(forced.project.name, "을/를")} 만들었어요.`, `Duplicated ‘${forced.project.name}’.`),
          { tone: "success" },
        );
      } else {
        showToast(L("브랜드를 복제하지 못했어요.", "Couldn't duplicate the brand."), { tone: "error" });
      }
    });
  };

  const handleRename = async (project: BrandProject) => {
    const newName = await openRenameDialog(project.name);
    if (!newName || newName === project.name) return;
    store.updateProject(project.id, { name: newName });
    showToast(
      L(`이름을 ‘${newName}’${josa(newName, "으로/로")} 바꿨어요.`, `Renamed to ‘${newName}’.`),
      { tone: "success" },
    );
  };

  const renderProjectCard = (project: BrandProject): HTMLElement => {
    const kitHref = `#/kit/${encodeURIComponent(project.id)}`;
    return h(
      "article",
      { class: "brand-card", attrs: { "data-project-id": project.id } },
      h(
        "div",
        { class: "brand-card__top" },
        h(
          "a",
          { class: "brand-card__thumb-link", href: kitHref, attrs: { "aria-hidden": "true", tabindex: -1 } },
          renderBrandThumbnail(project, 88),
        ),
        h(
          "div",
          { class: "brand-card__info" },
          h("h3", { class: "brand-card__name" }, h("a", { href: kitHref, text: project.name })),
          h("p", {
            class: "brand-card__meta",
            text: L(
              `${paletteNameFor(project)} · ${formatUpdatedAt(project.updatedAt)} 수정`,
              `${paletteNameFor(project)} · Edited ${formatUpdatedAt(project.updatedAt)}`,
            ),
          }),
          h("p", {
            class: "brand-card__tags",
            text: `${USE_CASE_LABELS[project.useCase]} · ${TONE_LABELS[project.tone]}`,
          }),
        ),
      ),
      h(
        "div",
        { class: "brand-card__actions" },
        h("a", {
          class: "btn btn--primary btn--sm",
          href: kitHref,
          text: L("열기", "Open"),
          attrs: { "aria-label": L(`${project.name} 브랜드 키트 열기`, `Open ${project.name} brand kit`) },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("복제", "Duplicate"),
          attrs: { "aria-label": L(`${project.name} 복제`, `Duplicate ${project.name}`) },
          on: { click: () => handleDuplicate(project) },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: L("이름 변경", "Rename"),
          attrs: { "aria-label": L(`${project.name} 이름 변경`, `Rename ${project.name}`) },
          on: { click: () => void handleRename(project) },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm btn--danger-text",
          text: L("삭제", "Delete"),
          attrs: { "aria-label": L(`${project.name} 삭제`, `Delete ${project.name}`) },
          on: { click: () => void handleDelete(project) },
        }),
      ),
    );
  };

  const openTemplate = (project: BrandProject, template: TemplateId) => {
    store.updateProject(project.id, { activeTemplate: template });
    ctx.navigate(`/kit/${encodeURIComponent(project.id)}`);
  };

  const renderDynamic = () => {
    const state = store.getState();
    const projects = [...state.projects].sort((a, b) => b.updatedAt - a.updatedAt);
    countEl.textContent = `(${state.projects.length} / ${MAX_PROJECTS})`;

    // 저장 안내
    replaceChildren(loadNoticeSlot);
    if (state.loadNotice) {
      loadNoticeSlot.appendChild(
        h(
          "div",
          { class: "callout callout--error", role: "status" },
          h("p", { text: state.loadNotice }),
          h("button", {
            type: "button",
            class: "btn btn--ghost btn--sm",
            text: L("확인", "OK"),
            on: { click: () => store.dismissLoadNotice() },
          }),
        ),
      );
    }

    // 저장 상한 안내 (10 / 10)
    replaceChildren(limitSlot);
    if (state.projects.length >= MAX_PROJECTS) {
      limitSlot.appendChild(
        h(
          "div",
          { class: "callout callout--warn home-limit-banner", attrs: { "data-testid": "limit-banner" } },
          h("p", {
            text: L(
              `브랜드가 가득 찼어요 (${MAX_PROJECTS} / ${MAX_PROJECTS}). 새 브랜드를 만들려면 ‘전체 내보내기’로 백업한 뒤 필요 없는 브랜드를 정리하거나, ‘전체 가져오기’로 백업을 옮겨 오세요.`,
              `All ${MAX_PROJECTS} brand slots are full (${MAX_PROJECTS} / ${MAX_PROJECTS}). To make a new brand, back up with ‘Export all’ and delete brands you no longer need, or move your backup here with ‘Import all’.`,
            ),
          }),
          h(
            "div",
            { class: "home-limit-banner__actions" },
            h("button", { type: "button", class: "btn btn--ghost btn--sm", text: L("전체 내보내기", "Export all"), on: { click: handleExportBackup } }),
            h("button", {
              type: "button",
              class: "btn btn--ghost btn--sm",
              text: L("전체 가져오기", "Import all"),
              on: {
                click: () => {
                  backupInput.value = "";
                  backupInput.click();
                },
              },
            }),
          ),
        ),
      );
    }

    // 내 브랜드 목록
    replaceChildren(projectsSlot);
    if (projects.length === 0) {
      projectsSlot.appendChild(
        h(
          "div",
          { class: "empty-state" },
          h("p", { class: "empty-state__title", text: L("아직 만든 브랜드가 없어요", "No brands yet") }),
          h("p", {
            text: L(
              "키워드 두 개와 분위기만 고르면 이름 후보 5개가 나와요. 첫 브랜드를 만들어 볼까요?",
              "Just pick two keywords and a mood to get 5 name ideas. Want to make your first brand?",
            ),
          }),
          h("button", {
            type: "button",
            class: "btn btn--primary",
            text: L("첫 브랜드 만들기", "Create your first brand"),
            on: { click: startNewBrand },
          }),
        ),
      );
    } else {
      const grid = h("div", { class: "brand-grid" });
      for (const project of projects) grid.appendChild(renderProjectCard(project));
      projectsSlot.appendChild(grid);
    }

    // 최근 템플릿
    const recent = projects[0];
    recentSection.hidden = !recent;
    replaceChildren(recentSlot);
    if (recent) {
      const chips = h("div", { class: "template-chips" });
      for (const id of TEMPLATE_IDS) {
        const meta = TEMPLATES[id];
        chips.appendChild(
          h("button", {
            type: "button",
            class: "template-chip",
            attrs: { "aria-label": L(`${recent.name} ${meta.label} 템플릿 열기`, `Open ${recent.name} ${meta.label} template`) },
            on: { click: () => openTemplate(recent, id) },
          },
            h("span", { class: "template-chip__label", text: meta.label }),
            h("span", { class: "template-chip__ratio", text: meta.ratioLabel }),
          ),
        );
      }
      recentSlot.appendChild(
        h("div", { class: "recent" },
          chips,
          h(
            "p",
            { class: "recent__who" },
            L("‘", "Open a template for "),
            h("strong", { text: recent.name }),
            L("’ 브랜드의 템플릿을 바로 열어요.", " right away."),
          ),
        ),
      );
    }

    // 전체 삭제 버튼 상태
    const clearBtn = screen.querySelector<HTMLButtonElement>('[data-testid="clear-all"]');
    if (clearBtn) clearBtn.disabled = state.projects.length === 0 && !state.draft;
  };

  append(screen, header.el, main);
  append(root, screen);
  renderDynamic();
  const unsubscribe = store.subscribe(renderDynamic);

  // 도움말에 있는 라이선스 안내처럼 모달에서 홈으로 돌아올 때 포커스가 앱에 남도록
  root.tabIndex = -1;

  return () => {
    unsubscribe();
  };
}
