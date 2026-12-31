import type { AppContext } from "../app/router";
import { TONE_DESCRIPTIONS, TONE_LABELS } from "../data/naming";
import { getKeywordTags } from "../data/tags";
import { L } from "../i18n/lang";
import { createEmptyDraft, TONES, USE_CASE_LABELS, USE_CASES } from "../domain/brand";
import { KEYWORD_MAX, validateKeyword } from "../domain/text";
import type { BrandDraft, Tone, UseCase } from "../domain/types";
import { append, filterNameChars, h } from "./dom";
import { createTextField, type TextFieldHandle } from "./fields";
import { createHeader } from "./header";
import { showToast } from "./toast";

export function mountSetup(root: HTMLElement, ctx: AppContext): () => void {
  const { store } = ctx;
  const initialDraft = store.getState().draft ?? createEmptyDraft();
  let draft: BrandDraft = {
    ...initialDraft,
    keywords: [initialDraft.keywords[0] ?? "", initialDraft.keywords[1] ?? ""],
  };
  store.saveDraft(draft);

  const updateDraft = (patch: Partial<BrandDraft>) => {
    draft = { ...draft, ...patch };
    store.saveDraft(draft);
  };

  const header = createHeader({
    backHref: "#/home",
    backLabel: L("홈", "Home"),
    eyebrow: L("새 브랜드 · 1 / 2", "New brand · 1 / 2"),
    title: L("브랜드 설정", "Brand setup"),
  });

  // ── 업종/용도 ──────────────────────────────────────────
  const useCaseFieldset = h("fieldset", { class: "field-group" },
    h("legend", { class: "field-group__legend", text: L("업종/용도", "Category / use") }),
    h(
      "div",
      { class: "radio-cards radio-cards--three" },
      USE_CASES.map((useCase: UseCase) => {
        const input = h("input", {
          type: "radio",
          name: "useCase",
          value: useCase,
          checked: draft.useCase === useCase,
          on: {
            change: () => {
              if (input.checked) updateDraft({ useCase });
            },
          },
        });
        return h("label", { class: "radio-card" }, input, h("span", { class: "radio-card__label", text: USE_CASE_LABELS[useCase] }));
      }),
    ),
  );

  // ── 키워드 ─────────────────────────────────────────────
  const keywordErrors: Array<HTMLElement | null> = [null, null];
  const fields: TextFieldHandle[] = [];
  const tagButtons = new Map<string, HTMLButtonElement>();

  const syncKeywordInputs = () => {
    fields.forEach((field, index) => field.setValue(draft.keywords[index] ?? ""));
    syncTags();
  };

  const clearKeywordError = (index: number) => {
    fields[index]?.setError(null);
  };

  const setKeywordAt = (index: 0 | 1, raw: string) => {
    const filtered = filterNameChars(raw).replace(/\s/g, "").slice(0, KEYWORD_MAX);
    const keywords: [string, string] = [...draft.keywords] as [string, string];
    keywords[index] = filtered;
    updateDraft({ keywords });
    if (fields[index] && fields[index].input.value !== filtered) fields[index].input.value = filtered;
    if (fields[index]) {
      // 입력 중에는 글자 수만 갱신하고 오류는 지운다
      fields[index].setError(null);
      const counterText = `${[...filtered].length} / ${KEYWORD_MAX}`;
      const counter = fields[index].counterEl;
      if (counter) counter.textContent = counterText;
    }
    syncTags();
  };

  const syncTags = () => {
    const selected = new Set(draft.keywords.filter((k) => k.length > 0));
    for (const [tag, button] of tagButtons) {
      const active = selected.has(tag);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      button.classList.toggle("tag-chip--active", active);
    }
  };

  const handleTagClick = (tag: string) => {
    const keywords: [string, string] = [draft.keywords[0] ?? "", draft.keywords[1] ?? ""];
    const existingIndex = keywords.findIndex((k) => k === tag);
    if (existingIndex >= 0) {
      keywords[existingIndex as 0 | 1] = "";
    } else if (keywords[0] === "") {
      keywords[0] = tag;
    } else if (keywords[1] === "") {
      keywords[1] = tag;
    } else {
      showToast(L("키워드는 2개까지 고를 수 있어요. 하나를 먼저 빼 주세요.", "You can pick up to 2 keywords. Remove one first."));
      return;
    }
    updateDraft({ keywords });
    clearKeywordError(0);
    clearKeywordError(1);
    syncKeywordInputs();
  };

  ([0, 1] as const).forEach((index) => {
    const field = createTextField({
      id: `keyword-${index + 1}`,
      label: L(`키워드 ${index + 1}`, `Keyword ${index + 1}`),
      value: draft.keywords[index] ?? "",
      maxLength: KEYWORD_MAX,
      placeholder: index === 0 ? L("예: 팝콘", "e.g. popcorn") : L("예: 구름", "e.g. cloud"),
      hint: L("1~6자, 한글·영문·숫자", "1–6 characters: Korean/English letters, numbers"),
      showCount: true,
      onInput: (value) => setKeywordAt(index, value),
    });
    fields.push(field);
    keywordErrors[index] = field.errorEl;
  });

  const tagGrid = h(
    "div",
    {
      class: "tag-grid",
      attrs: { role: "group", "aria-label": L("추천 키워드 태그 40개", "40 suggested keyword tags") },
    },
    getKeywordTags().map((tag) => {
      const button = h("button", {
        type: "button",
        class: "tag-chip",
        text: tag,
        attrs: { "aria-pressed": "false", "data-tag": tag },
        on: { click: () => handleTagClick(tag) },
      });
      tagButtons.set(tag, button);
      return button;
    }),
  );

  const keywordFieldset = h(
    "fieldset",
    { class: "field-group" },
    h("legend", { class: "field-group__legend", text: L("키워드 (2개)", "Keywords (2)") }),
    h("p", {
      class: "field__hint",
      text: L(
        "가게나 프로젝트를 떠올리게 하는 낱말을 두 개 골라요. 직접 입력하거나 아래 추천 태그를 눌러도 돼요.",
        "Pick two words that remind you of your shop or project. Type them in or tap a suggested tag below.",
      ),
    }),
    h("div", { class: "keyword-slots" }, fields[0].wrap, fields[1].wrap),
    h(
      "details",
      { class: "tag-picker", open: true },
      h("summary", { class: "tag-picker__summary", text: L("추천 태그 40개 보기", "Show 40 suggested tags") }),
      h("p", {
        class: "field__hint",
        text: L(
          "태그를 누르면 빈 키워드 칸에 차례로 들어가요. 다시 누르면 빠져요.",
          "Tap a tag to fill the next empty keyword slot. Tap it again to remove it.",
        ),
      }),
      tagGrid,
    ),
  );

  // ── 분위기 ─────────────────────────────────────────────
  const toneFieldset = h("fieldset", { class: "field-group" },
    h("legend", { class: "field-group__legend", text: L("분위기", "Mood") }),
    h(
      "div",
      { class: "radio-cards radio-cards--four" },
      TONES.map((tone: Tone) => {
        const input = h("input", {
          type: "radio",
          name: "tone",
          value: tone,
          checked: draft.tone === tone,
          on: {
            change: () => {
              if (input.checked) updateDraft({ tone });
            },
          },
        });
        return h(
          "label",
          { class: "radio-card radio-card--stacked" },
          input,
          h("span", { class: "radio-card__label", text: TONE_LABELS[tone] }),
          h("span", { class: "radio-card__desc", text: TONE_DESCRIPTIONS[tone] }),
        );
      }),
    ),
  );

  const formError = h("p", { class: "form-error", role: "alert", hidden: true });
  const submitButton = h("button", {
    type: "submit",
    class: "btn btn--primary btn--lg btn-pulse",
    text: L("이름 후보 만들기 →", "Get name ideas →"),
    attrs: { "data-testid": "make-names" },
  });

  const form = h(
    "form",
    { class: "setup-form", attrs: { novalidate: true } },
    useCaseFieldset,
    keywordFieldset,
    toneFieldset,
    formError,
    h("div", { class: "setup-form__actions" }, submitButton),
  );

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const results = [validateKeyword(draft.keywords[0] ?? ""), validateKeyword(draft.keywords[1] ?? "")];
    let firstInvalid = -1;
    results.forEach((result, index) => {
      if (!result.ok) {
        fields[index].setError(result.reason);
        if (firstInvalid < 0) firstInvalid = index;
      } else {
        fields[index].setError(null);
      }
    });
    if (firstInvalid >= 0) {
      formError.textContent = L(
        "키워드 두 개를 모두 채워 주세요. (한글·영문·숫자 1~6자)",
        "Please fill in both keywords. (Korean/English letters or numbers, 1–6 characters)",
      );
      formError.hidden = false;
      fields[firstInvalid].input.focus();
      return;
    }
    formError.hidden = true;
    const keywords: [string, string] = [
      (results[0] as { ok: true; value: string }).value,
      (results[1] as { ok: true; value: string }).value,
    ];
    const changed =
      keywords[0] !== initialDraft.keywords[0] ||
      keywords[1] !== initialDraft.keywords[1];
    const next: BrandDraft = {
      useCase: draft.useCase,
      keywords,
      tone: draft.tone,
      variant: changed ? 0 : draft.variant,
    };
    store.saveDraft(next);
    ctx.navigate("/names");
  });

  const main = h(
    "main",
    { id: "main", class: "setup", tabindex: -1 },
    h("div", { class: "setup-intro" },
      h("p", {
        class: "setup-intro__lead",
        text: L(
          "어떤 가게나 프로젝트인지 알려 주면 어울리는 이름 후보 5개를 만들어 드려요.",
          "Tell us about your shop or project, and we'll create 5 name ideas that fit.",
        ),
      }),
      h("p", {
        class: "setup-intro__sub",
        text: L(
          "1분이면 충분해요. 키워드와 분위기는 나중에 이름 후보 화면에서 다시 바꿀 수 있어요.",
          "It takes about a minute. You can change the keywords and mood later on the name ideas screen.",
        ),
      }),
    ),
    form,
    h("p", {
      class: "setup-footnote",
      text: L(
        "이름 후보는 아이디어용이에요. 실제 사용 전 공식 상표 검색으로 중복을 확인하세요.",
        "Name ideas are for inspiration only. Check for duplicates in an official trademark search before you use one.",
      ),
    }),
  );

  const screen = h("div", { class: "screen screen--setup" }, header.el, main);
  append(root, screen);

  // 초기 태그 상태 반영
  syncKeywordInputs();

  return () => {
    // 별도 구독 없음
  };
}
