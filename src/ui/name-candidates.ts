import type { AppContext } from "../app/router";
import { TONE_LABELS } from "../data/naming";
import {
  generateNames,
  MAX_VARIANT,
  validateCustomName,
} from "../domain/naming";
import { josa, validateKeyword } from "../domain/text";
import { L } from "../i18n/lang";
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
    backLabel: L("설정", "Setup"),
    eyebrow: L("새 브랜드 · 2 / 2", "New brand · 2 / 2"),
    title: L("이름 후보 5개", "5 name ideas"),
  });

  const live = h("p", { class: "sr-only", attrs: { "aria-live": "polite", "aria-atomic": "true" } });
  const list = h("ol", { class: "candidate-list", id: "candidate-list", attrs: { "aria-label": L("이름 후보 5개", "5 name ideas") } });
  const variantLabel = h("span", { class: "names-variant", attrs: { "data-testid": "variant-label" } });
  const nextBtn = h("button", {
    type: "button",
    class: "btn btn--ghost",
    text: L("다른 느낌 보기 ↻", "See a different vibe ↻"),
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
        title: L("브랜드가 이미 10개예요", "You already have 10 brands"),
        message: L(
          `가장 오래전에 수정한 ‘${oldest.name}’${josa(oldest.name, "을/를")} 삭제하고 ‘${name}’ 브랜드를 새로 저장할까요?`,
          `Delete the oldest brand ‘${oldest.name}’ and save ‘${name}’ as a new brand?`,
        ),
        confirmLabel: L("삭제하고 저장", "Delete and save"),
        danger: true,
      });
      if (!confirmed) return;
      const forced = store.createProjectFromDraft(draft, name, source, { replaceOldest: true });
      if (forced.ok) {
        ctx.navigate(`/kit/${encodeURIComponent(forced.project.id)}`);
      } else {
        showToast(L("브랜드를 저장하지 못했어요. 다시 시도해 주세요.", "Couldn't save the brand. Please try again."), { tone: "error" });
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
          h("span", { class: "sr-only", text: L("추천 이유: ", "Why this name: ") }),
          candidate.reason,
        ),
        candidate.soundHint ? h("p", { class: "candidate-card__hint", text: candidate.soundHint }) : null,
      ),
      h("button", {
        type: "button",
        class: "btn btn--primary btn-pulse candidate-card__select",
        text: L("선택", "Choose"),
        attrs: {
          "aria-label": L(`${candidate.name} 선택`, `Choose ${candidate.name}`),
          "data-testid": "select-candidate",
        },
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
    variantLabel.textContent = L(
      `변형 ${draft.variant + 1} / ${MAX_VARIANT + 1}`,
      `Variation ${draft.variant + 1} / ${MAX_VARIANT + 1}`,
    );
    nextBtn.disabled = draft.variant >= MAX_VARIANT;
    nextBtn.title = nextBtn.disabled
      ? L("마지막 변형이에요", "This is the last variation")
      : L("같은 키워드로 다른 느낌의 이름을 봐요", "See names with a different vibe from the same keywords");
    if (announce) {
      live.textContent = L(
        `새 이름 후보 5개를 만들었어요. (변형 ${draft.variant + 1})`,
        `Made 5 new name ideas. (Variation ${draft.variant + 1})`,
      );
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
    label: L("직접 정할 이름", "Name your own"),
    maxLength: 12,
    placeholder: L("2~12자, 한글·영문·숫자·공백", "2–12 characters: Korean/English letters, numbers, spaces"),
    hint: L("사용 전 공식 상표 검색으로 중복을 확인하세요.", "Check for duplicates in an official trademark search before you use it."),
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
    h("h2", { class: "direct-name__title", text: L("직접 정하기", "Choose your own") }),
    h("p", {
      class: "direct-name__hint",
      text: L(
        "마음에 드는 후보가 없나요? 쓸 수 없는 표현과 유명 브랜드 이름은 정할 수 없어요.",
        "Not seeing one you like? You can't use restricted phrases or famous brand names.",
      ),
    }),
    customField.wrap,
    h("button", {
      type: "submit",
      class: "btn btn--primary",
      text: L("이 이름으로 정하기", "Use this name"),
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
      await printCandidatesSheet(
        names,
        draft,
        L(
          `‘${draft.keywords[0]}·${draft.keywords[1]}’ 이름 후보 비교`,
          `Name ideas comparison: ‘${draft.keywords[0]}·${draft.keywords[1]}’`,
        ),
      );
      live.textContent = L(
        "이름 후보 비교 카드를 인쇄 창으로 열었어요. (A4 세로 1장)",
        "Opened the name ideas comparison card in the print window. (1 A4 portrait page)",
      );
    } catch (error) {
      console.error(error);
      showToast(
        L("인쇄 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.", "Couldn't open the print window. Please try again in a moment."),
        { tone: "error" },
      );
    }
  };
  const printCandidatesBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("후보 5개 비교 카드 인쇄 (A4)", "Print 5-idea comparison card (A4)"),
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
    h("p", {
      class: "names-lead",
      text: L(
        "마음에 드는 이름을 하나 고르세요. 같은 키워드로도 ‘다른 느낌 보기’를 누르면 새 후보 5개가 나와요.",
        "Pick a name you like. Even with the same keywords, tap ‘See a different vibe’ for 5 new ideas.",
      ),
    }),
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
        h("p", {
          text: L(
            "이 이름은 아이디어예요. 실제로 쓰기 전에 공식 상표 검색과 상호·도메인 중복을 꼭 확인하세요.",
            "These names are ideas only. Before using one, be sure to check official trademark search and business-name/domain duplicates.",
          ),
        }),
        h("p", {
          text: L(
            "유명 브랜드·캐릭터를 닮은 이름은 모방이 될 수 있어요. 앱은 일부 유명 상표와 쓸 수 없는 표현만 자동으로 거릅니다.",
            "Names that resemble famous brands or characters may be imitation. The app only filters some famous trademarks and restricted phrases automatically.",
          ),
        }),
      ),
    ),
    h("div", { class: "names-back" },
      h("a", { class: "btn btn--ghost", href: "#/setup", text: L("← 설정으로 돌아가기", "← Back to setup") }),
    ),
  );

  append(root, h("div", { class: "screen screen--names" }, header.el, main));
  renderCandidates(false);

  return () => undefined;
}
