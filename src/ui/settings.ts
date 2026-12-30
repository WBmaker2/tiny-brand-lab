import type { Store } from "../app/store";
import type { Settings } from "../domain/types";
import { h, setChecked } from "./dom";
import { openModal } from "./modal";

/** 설정 대화상자: 글자 크기·움직임 줄이기·대비 경고. 바꾸는 즉시 저장한다 */
export function openSettingsDialog(store: Store): void {
  const current = store.getState().settings;

  const fontRadios = (
    [
      ["md", "보통"],
      ["lg", "크게"],
    ] as Array<[Settings["fontSize"], string]>
  ).map(([value, label]) => {
    const input = h("input", {
      type: "radio",
      name: "settings-font-size",
      value,
      checked: current.fontSize === value,
      on: {
        change: () => {
          if (input.checked) store.updateSettings({ fontSize: value });
        },
      },
    });
    return h("label", { class: "choice-pill" }, input, h("span", { text: label }));
  });

  const motionInput = h("input", {
    type: "checkbox",
    id: "settings-reduced-motion",
    checked: current.reducedMotion,
    on: {
      change: () => store.updateSettings({ reducedMotion: motionInput.checked }),
    },
  });

  const warningInput = h("input", {
    type: "checkbox",
    id: "settings-contrast-warnings",
    checked: current.contrastWarnings,
    on: {
      change: () => store.updateSettings({ contrastWarnings: warningInput.checked }),
    },
  });

  const content = h(
    "div",
    { class: "settings" },
    h(
      "fieldset",
      { class: "field-group" },
      h("legend", { text: "글자 크기" }),
      h("div", { class: "choice-row" }, fontRadios),
      h("p", { class: "field__hint", text: "앱 화면의 글자를 보통 또는 크게 보여 줘요." }),
    ),
    h(
      "div",
      { class: "field-group" },
      h(
        "label",
        { class: "check-row", for: "settings-reduced-motion" },
        motionInput,
        h("span", { text: "움직임 줄이기" }),
      ),
      h("p", {
        class: "field__hint",
        text: "템플릿 전환과 알림 움직임을 줄여요. 기기에서 ‘동작 줄이기’를 켰다면 자동으로 줄어요.",
      }),
    ),
    h(
      "div",
      { class: "field-group" },
      h(
        "label",
        { class: "check-row", for: "settings-contrast-warnings" },
        warningInput,
        h("span", { text: "대비 경고 보여 주기" }),
      ),
      h("p", {
        class: "field__hint",
        text: "끄면 대비 경고 배너와 저장 전 확인 창이 나오지 않아요.",
      }),
    ),
    h("p", { class: "field__hint", text: "설정은 이 기기에만 저장돼요." }),
  );

  // 체크박스 상태를 저장소 변화와 동기화 (다른 곳에서 바뀌는 경우는 없지만 안전하게)
  const unsubscribe = store.subscribe((state) => {
    setChecked(motionInput, state.settings.reducedMotion);
    setChecked(warningInput, state.settings.contrastWarnings);
  });

  openModal({
    title: "설정",
    content,
    size: "sm",
    buttons: [{ label: "닫기", variant: "primary" }],
    onClose: unsubscribe,
  });
}
