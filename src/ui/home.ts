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
import { parseProjectJson, PROJECT_JSON_MAX_BYTES } from "../export/project-json";
import { renderBrandThumbnail } from "../render/brand-mark";
import { append, h, replaceChildren } from "./dom";
import { openHelpDialog } from "./guide";
import { createHeader } from "./header";
import { openLicensesDialog } from "./licenses";
import { alertDialog, confirmDialog } from "./modal";
import { openRenameDialog } from "./rename-dialog";
import { openSettingsDialog } from "./settings";
import { openTeacherGuideDialog } from "./teacher-guide";
import { showToast } from "./toast";
import { openUpdateHistoryDialog } from "./update-history";

function formatUpdatedAt(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", {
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
  return preset ? preset.name : "내가 만든 팔레트";
}

export function mountHome(root: HTMLElement, ctx: AppContext): () => void {
  const { store } = ctx;
  const screen = h("div", { class: "screen screen--home" });

  const settingsBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: "설정",
    attrs: { "aria-label": "설정 열기" },
    on: { click: () => openSettingsDialog(store) },
  });
  const helpBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: "도움말",
    attrs: { "aria-label": "도움말 열기" },
    on: { click: () => openHelpDialog() },
  });
  const header = createHeader({
    title: "브랜드 간판 연구소",
    actions: [settingsBtn, helpBtn],
    actionsLabel: "홈 도구",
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
        title: "가져오지 못했어요",
        message: "파일이 너무 커요. 1MB 이하의 브랜드 JSON만 가져올 수 있어요.",
        okLabel: "확인",
      });
      importInput.value = "";
      return;
    }
    let text = "";
    try {
      text = await file.text();
    } catch {
      await alertDialog({ title: "가져오지 못했어요", message: "파일을 읽지 못했어요. 다시 시도해 주세요.", okLabel: "확인" });
      importInput.value = "";
      return;
    }
    const parsed = parseProjectJson(text);
    if (!parsed.ok) {
      await alertDialog({ title: "가져오지 못했어요", message: parsed.reason, okLabel: "확인" });
      importInput.value = "";
      return;
    }
    const proceed = await confirmDialog({
      title: "브랜드를 가져올까요?",
      message: `‘${parsed.project.name}’ 브랜드를 이 기기에 새 브랜드로 추가해요. 지금 저장된 브랜드는 그대로 남아요.`,
      confirmLabel: "가져오기",
      cancelLabel: "취소",
    });
    importInput.value = "";
    if (!proceed) return;

    let result = store.addImportedProject(parsed.project);
    if (!result.ok) {
      const oldest = result.oldest;
      const replace = await confirmDialog({
        title: "브랜드가 이미 10개예요",
        message: `가장 오래전에 수정한 ‘${oldest.name}’${josa(oldest.name, "을/를")} 삭제하고 가져온 브랜드를 추가할까요?`,
        confirmLabel: "삭제하고 가져오기",
        danger: true,
      });
      if (!replace) return;
      result = store.addImportedProject(parsed.project, { replaceOldest: true });
    }
    if (result.ok) {
      showToast(`‘${result.project.name}’ 브랜드를 가져왔어요.`, { tone: "success" });
      ctx.navigate(`/kit/${encodeURIComponent(result.project.id)}`);
    } else {
      showToast("브랜드를 가져오지 못했어요.", { tone: "error" });
    }
  };

  const loadNoticeSlot = h("div", { class: "home__notice-slot" });
  const projectsSlot = h("div", { class: "brand-grid-slot" });
  const countEl = h("span", { class: "section-count", text: `(0 / ${MAX_PROJECTS})` });
  const recentSlot = h("div", { class: "recent-slot" });
  const recentSection = h(
    "section",
    { class: "home-section", attrs: { "aria-labelledby": "recent-heading" } },
    h(
      "div",
      { class: "section-head" },
      h("h2", { id: "recent-heading", class: "section-title", text: "최근 템플릿" }),
      h("p", { class: "section-sub", text: "마지막으로 편집한 브랜드의 템플릿을 바로 열어요." }),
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
      h("p", { class: "home-hero__kicker", text: "미술 · 창작 체험 · 진로(창업) 수업용 브랜딩 스튜디오" }),
      h("h2", { id: "hero-title", class: "home-hero__title", text: "우리 가게의 이름과 간판을 30분 안에 만들어요" }),
      h("p", {
        class: "home-hero__desc",
        text: "키워드와 분위기를 고르면 이름 후보가 나오고, 팔레트·폰트·심볼로 간판·로고 카드·메뉴판·포스터·브랜드 가이드 카드를 완성해요. AI나 서버 없이 브라우저 안에서만 동작해요.",
      }),
      h("div", { class: "home-hero__actions" },
        h("button", {
          type: "button",
          class: "btn btn--primary btn--lg btn-pulse",
          text: "＋ 새 브랜드 만들기",
          attrs: { "data-testid": "new-brand" },
          on: { click: startNewBrand },
        }),
      ),
      h(
        "div",
        { class: "home-hero__badges", attrs: { "aria-label": "이 앱의 특징" } },
        h("span", { class: "pill", text: "이름 후보 5개" }),
        h("span", { class: "pill", text: "팔레트 12종" }),
        h("span", { class: "pill", text: "OFL 폰트 4종" }),
        h("span", { class: "pill", text: "심볼 24종" }),
        h("span", { class: "pill", text: "템플릿 5종" }),
        h("span", { class: "pill", text: "오프라인 동작" }),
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
        h("h2", { id: "brands-heading", class: "section-title" }, "내 브랜드 ", countEl),
        h("p", { class: "section-sub", text: `이 기기에만 저장되고 최대 ${MAX_PROJECTS}개까지 만들 수 있어요.` }),
      ),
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
          h("p", { class: "guide-teaser__kicker", text: "브랜드 가이드 카드" }),
          h("h2", { id: "guide-heading", class: "guide-teaser__title", text: "만든 브랜드를 한 장의 안내 카드로 정리해요" }),
          h("p", {
            class: "guide-teaser__desc",
            text: "로고 가로형·세로형, 팔레트 5색과 hex 코드, 폰트 이름과 견본, 슬로건, 사용 팁 3가지, 라이선스와 상표 확인 안내가 A4 한 장에 담겨요. 모둠 발표 자료나 창업 수업 과제로 그대로 인쇄할 수 있어요.",
          }),
          h(
            "ul",
            { class: "guide-teaser__list" },
            h("li", { text: "A4 세로 1장 인쇄(PDF 저장)" }),
            h("li", { text: "팔레트 이름 대신 hex 코드와 대비 통과 여부 표시" }),
            h("li", { text: "폰트 라이선스(OFL)와 상표 확인 안내 포함" }),
          ),
        ),
        h("div", { class: "guide-teaser__preview", attrs: { "aria-hidden": "true" } },
          h("div", { class: "guide-paper" },
            h("div", { class: "guide-paper__bar" }),
            h("div", { class: "guide-paper__title", text: "구름팝 · 브랜드 가이드" }),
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
      { class: "home-section", attrs: { "aria-label": "이름 사용 안내" } },
      h(
        "div",
        { class: "callout callout--warn notice-trademark" },
        h("p", {
          text: "이름 후보는 아이디어용이에요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요.",
        }),
        h("p", {
          text: "유명 브랜드·캐릭터를 닮은 이름과 로고는 모방이 될 수 있어요. 앱은 일부 유명 상표와 쓸 수 없는 표현만 자동으로 거르며, 모든 상표를 확인하지는 않아요.",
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
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: "업데이트 내역", on: { click: () => openUpdateHistoryDialog() } }),
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: "교사 가이드", attrs: { "data-testid": "teacher-guide" }, on: { click: () => openTeacherGuideDialog() } }),
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: "도움말", on: { click: () => openHelpDialog() } }),
        h("button", { type: "button", class: "btn btn--ghost btn--sm", text: "라이선스", on: { click: () => openLicensesDialog() } }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: "JSON 가져오기",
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
          class: "btn btn--ghost btn--sm btn--danger-text",
          text: "전체 삭제",
          attrs: { "data-testid": "clear-all" },
          on: { click: () => handleClearAll() },
        }),
      ),
      h("p", {
        class: "home-footer__note",
        text: "브랜드 간판 연구소 · 모든 데이터는 이 브라우저에만 저장돼요 · 폰트 OFL, 아이콘·패턴·팔레트 자체 제작",
      }),
    ),
  );

  const handleClearAll = async () => {
    const count = store.getState().projects.length;
    if (count === 0 && !store.getState().draft) {
      showToast("지울 내용이 없어요.");
      return;
    }
    const ok = await confirmDialog({
      title: "전체 삭제할까요?",
      message: `저장한 브랜드 ${count}개와 작성 중인 내용을 모두 지워요. 되돌릴 수 없어요.`,
      confirmLabel: "전체 삭제",
      danger: true,
    });
    if (!ok) return;
    store.clearAllProjects();
    showToast("저장한 브랜드를 모두 지웠어요.", { tone: "success" });
  };

  // ── 프로젝트 카드 ───────────────────────────────────────
  const handleDelete = async (project: BrandProject) => {
    const ok = await confirmDialog({
      title: "브랜드를 삭제할까요?",
      message: `‘${project.name}’${josa(project.name, "을/를")} 삭제하면 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      danger: true,
    });
    if (!ok) return;
    store.deleteProject(project.id);
    showToast(`‘${project.name}’${josa(project.name, "을/를")} 삭제했어요.`);
  };

  const handleDuplicate = (project: BrandProject) => {
    const attempt = store.duplicateProject(project.id);
    if (attempt.ok) {
      showToast(`‘${attempt.project.name}’${josa(attempt.project.name, "을/를")} 만들었어요.`, { tone: "success" });
      return;
    }
    if (attempt.reason === "missing") {
      showToast("복제할 브랜드를 찾지 못했어요.", { tone: "error" });
      return;
    }
    const oldest = attempt.oldest;
    void confirmDialog({
      title: "브랜드가 이미 10개예요",
      message: `가장 오래전에 수정한 ‘${oldest.name}’${josa(oldest.name, "을/를")} 삭제하고 ‘${project.name}’ 브랜드를 복제할까요?`,
      confirmLabel: "삭제하고 복제",
      danger: true,
    }).then((confirmed) => {
      if (!confirmed) return;
      const forced = store.duplicateProject(project.id, { replaceOldest: true });
      if (forced.ok) {
        showToast(`‘${forced.project.name}’${josa(forced.project.name, "을/를")} 만들었어요.`, { tone: "success" });
      } else {
        showToast("브랜드를 복제하지 못했어요.", { tone: "error" });
      }
    });
  };

  const handleRename = async (project: BrandProject) => {
    const newName = await openRenameDialog(project.name);
    if (!newName || newName === project.name) return;
    store.updateProject(project.id, { name: newName });
    showToast(`이름을 ‘${newName}’${josa(newName, "으로/로")} 바꿨어요.`, { tone: "success" });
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
            text: `${paletteNameFor(project)} · ${formatUpdatedAt(project.updatedAt)} 수정`,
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
          text: "열기",
          attrs: { "aria-label": `${project.name} 브랜드 키트 열기` },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: "복제",
          attrs: { "aria-label": `${project.name} 복제` },
          on: { click: () => handleDuplicate(project) },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm",
          text: "이름 변경",
          attrs: { "aria-label": `${project.name} 이름 변경` },
          on: { click: () => void handleRename(project) },
        }),
        h("button", {
          type: "button",
          class: "btn btn--ghost btn--sm btn--danger-text",
          text: "삭제",
          attrs: { "aria-label": `${project.name} 삭제` },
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
            text: "확인",
            on: { click: () => store.dismissLoadNotice() },
          }),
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
          h("p", { class: "empty-state__title", text: "아직 만든 브랜드가 없어요" }),
          h("p", { text: "키워드 두 개와 분위기만 고르면 이름 후보 5개가 나와요. 첫 브랜드를 만들어 볼까요?" }),
          h("button", {
            type: "button",
            class: "btn btn--primary",
            text: "첫 브랜드 만들기",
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
            attrs: { "aria-label": `${recent.name} ${meta.label} 템플릿 열기` },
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
          h("p", { class: "recent__who" }, "‘", h("strong", { text: recent.name }), "’ 브랜드의 템플릿을 바로 열어요."),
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
