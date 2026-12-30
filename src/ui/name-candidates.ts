import type { AppContext } from "../app/router";
import { TONE_LABELS } from "../data/naming";
import {
  generateNames,
  MAX_VARIANT,
  validateCustomName,
} from "../domain/naming";
import { josa, validateKeyword } from "../domain/text";
import type { BrandDraft, NameCandidate } from "../domain/types";
import { printCandidatesSheet } from "../export/candidates-print";
import { append, filterNameChars, h, replaceChildren } from "./dom";
import { createTextField } from "./fields";
import { createHeader } from "./header";
import { confirmDialog } from "./modal";
import { showToast } from "./toast";

export function mountNames(root: HTMLElement, ctx: AppContext): () => void {
  const { store } = ctx;
  const state = store.getState();
  const savedDraft = state.draft;
  const k1 = validateKeyword(savedDraft?.keywords[0] ?? "");
  const k2 = validateKeyword(savedDraft?.keywords[1] ?? "");
  if (!savedDraft || !k1.ok || !k2.ok) {
    // 설정을 거치지 않고 들어온 경우 설정 화면으로 보낸다
    ctx.replaceNavigate("/setup");
    return () => undefined;
  }

  let draft: BrandDraft = {
    ...savedDraft,
    keywords: [k1.value, k2.value],
  };
  store.saveDraft(draft);

  const header = createHeader({
    backHref: "#/setup",
    backLabel: "설정",
    eyebrow: "새 브랜드 · 2 / 2",
    title: "이름 후보 5개",
  });

  const live = h("p", { class: "sr-only", attrs: { "aria-live": "polite", "aria-atomic": "true" } });
  const list = h("ol", { class: "candidate-list", id: "candidate-list", attrs: { "aria-label": "이름 후보 5개" } });
  const variantLabel = h("span", { class: "names-variant", attrs: { "data-testid": "variant-label" } });
  const nextBtn = h("button", {
    type: "button",
    class: "btn btn--ghost",
    text: "다른 느낌 보기 ↻",
    attrs: { "data-testid": "next-variant" },
    on: { click: () => handleNextVariant() },
  });

  const finishBrand = async (name: string, source: "generated" | "custom") => {
    const attempt = store.createProjectFromDraft(draft, name, source);
    if (attempt.ok) {
      ctx.navigate(`/kit/${encodeURIComponent(attempt.project.id)}`);
      return;
    }
    if (attempt.reason === "limit") {
      const oldest = attempt.oldest;
      const confirmed = await confirmDialog({
        title: "브랜드가 이미 10개예요",
        message: `가장 오래전에 수정한 ‘${oldest.name}’${josa(oldest.name, "을/를")} 삭제하고 ‘${name}’ 브랜드를 새로 저장할까요?`,
        confirmLabel: "삭제하고 저장",
        danger: true,
      });
      if (!confirmed) return;
      const forced = store.createProjectFromDraft(draft, name, source, { replaceOldest: true });
      if (forced.ok) {
        ctx.navigate(`/kit/${encodeURIComponent(forced.project.id)}`);
      } else {
        showToast("브랜드를 저장하지 못했어요. 다시 시도해 주세요.", { tone: "error" });
      }
    }
  };

  const renderCandidateCard = (candidate: NameCandidate, index: number): HTMLElement => {
    return h(
      "li",
      { class: "candidate-card", attrs: { "data-candidate": candidate.name } },
      h("span", { class: "candidate-card__num", text: String(index + 1), attrs: { "aria-hidden": "true" } }),
      h(
        "div",
        { class: "candidate-card__body" },
        h("h3", { class: "candidate-card__name", text: candidate.name }),
        h("p", { class: "candidate-card__feel", text: candidate.feel }),
        h("p", { class: "candidate-card__reason" },
          h("span", { class: "sr-only", text: "추천 이유: " }),
          candidate.reason,
        ),
        candidate.soundHint ? h("p", { class: "candidate-card__hint", text: candidate.soundHint }) : null,
      ),
      h("button", {
        type: "button",
        class: "btn btn--primary btn-pulse candidate-card__select",
        text: "선택",
        attrs: { "aria-label": `${candidate.name} 선택`, "data-testid": "select-candidate" },
        on: { click: () => void finishBrand(candidate.name, "generated") },
      }),
    );
  };

  const renderCandidates = (announce: boolean) => {
    const names = generateNames({
      keywords: draft.keywords,
      tone: draft.tone,
      variant: draft.variant,
    });
    replaceChildren(
      list,
      ...names.map((candidate, index) => renderCandidateCard(candidate, index)),
    );
    variantLabel.textContent = `변형 ${draft.variant + 1} / ${MAX_VARIANT + 1}`;
    nextBtn.disabled = draft.variant >= MAX_VARIANT;
    nextBtn.title = nextBtn.disabled ? "마지막 변형이에요" : "같은 키워드로 다른 느낌의 이름을 봐요";
    if (announce) {
      live.textContent = `새 이름 후보 5개를 만들었어요. (변형 ${draft.variant + 1})`;
    }
  };

  const handleNextVariant = () => {
    if (draft.variant >= MAX_VARIANT) return;
    draft = { ...draft, variant: draft.variant + 1 };
    store.saveDraft(draft);
    renderCandidates(true);
  };

  // ── 직접 정하기 ────────────────────────────────────────
  const customField = createTextField({
    id: "custom-name",
    label: "직접 정할 이름",
    maxLength: 12,
    placeholder: "2~12자, 한글·영문·숫자·공백",
    hint: "사용 전 공식 상표 검색으로 중복을 확인하세요.",
    showCount: true,
    onInput: (value) => {
      const filtered = filterNameChars(value);
      if (filtered !== value) customField.setValue(filtered);
      customField.setError(null);
    },
    onKeydown: (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        submitCustomName();
      }
    },
  });

  const submitCustomName = () => {
    const result = validateCustomName(customField.input.value);
    if (!result.ok) {
      customField.setError(result.reason);
      customField.input.focus();
      return;
    }
    customField.setError(null);
    void finishBrand(result.normalized, "custom");
  };

  const customForm = h(
    "form",
    { class: "direct-name", attrs: { novalidate: true } },
    h("h2", { class: "direct-name__title", text: "직접 정하기" }),
    h("p", { class: "direct-name__hint", text: "마음에 드는 후보가 없나요? 쓸 수 없는 표현과 유명 브랜드 이름은 정할 수 없어요." }),
    customField.wrap,
    h("button", {
      type: "submit",
      class: "btn btn--primary",
      text: "이 이름으로 정하기",
      attrs: { "data-testid": "use-custom-name" },
    }),
  );
  customForm.addEventListener("submit", (event) => {
    event.preventDefault();
    submitCustomName();
  });

  const handlePrintCandidates = async () => {
    const names = generateNames({ keywords: draft.keywords, tone: draft.tone, variant: draft.variant });
    try {
      await printCandidatesSheet(names, draft, `‘${draft.keywords[0]}·${draft.keywords[1]}’ 이름 후보 비교`);
      live.textContent = "이름 후보 비교 카드를 인쇄 창으로 열었어요. (A4 세로 1장)";
    } catch (error) {
      console.error(error);
      showToast("인쇄 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.", { tone: "error" });
    }
  };
  const printCandidatesBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: "후보 5개 비교 카드 인쇄 (A4)",
    attrs: { "data-testid": "print-candidates" },
    on: { click: () => void handlePrintCandidates() },
  });

  const toolbar = h(
    "div",
    { class: "names-toolbar" },
    h(
      "div",
      { class: "names-summary" },
      h("span", { class: "tag-static", text: `#${draft.keywords[0]}` }),
      h("span", { class: "tag-static", text: `#${draft.keywords[1]}` }),
      h("span", { class: "tag-static tag-static--tone", text: TONE_LABELS[draft.tone] }),
      variantLabel,
    ),
    nextBtn,
  );

  const main = h(
    "main",
    { id: "main", class: "names", tabindex: -1 },
    h("p", { class: "names-lead", text: "마음에 드는 이름을 하나 고르세요. 같은 키워드로도 ‘다른 느낌 보기’를 누르면 새 후보 5개가 나와요." }),
    toolbar,
    live,
    list,
    h("div", { class: "names-tools" }, printCandidatesBtn),
    h(
      "div",
      { class: "names-lower" },
      customForm,
      h(
        "div",
        { class: "callout callout--warn names-disclaimer" },
        h("p", { text: "이 이름은 아이디어예요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요." }),
        h("p", { text: "유명 브랜드·캐릭터를 닮은 이름은 모방이 될 수 있어요. 앱은 일부 유명 상표와 쓸 수 없는 표현만 자동으로 거릅니다." }),
      ),
    ),
    h("div", { class: "names-back" },
      h("a", { class: "btn btn--ghost", href: "#/setup", text: "← 설정으로 돌아가기" }),
    ),
  );

  append(root, h("div", { class: "screen screen--names" }, header.el, main));
  renderCandidates(false);

  return () => undefined;
}
