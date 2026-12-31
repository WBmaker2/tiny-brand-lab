import { getOfflineFontStatus, prepareOfflineFonts, totalFontBytes } from "../app/fonts";
import type { Store } from "../app/store";
import type { Language, Settings } from "../domain/types";
import { L } from "../i18n/lang";
import { h, setChecked } from "./dom";
import { openModal, type ModalHandle } from "./modal";

/** 설정 대화상자: 언어·글자 크기·움직임 줄이기·대비 경고. 바꾸는 즉시 저장한다 */
export function openSettingsDialog(store: Store): void {
  const current = store.getState().settings;

  const fontRadios = (
    [
      ["md", L("보통", "Normal")],
      ["lg", L("크게", "Large")],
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

  // ── 언어 (한국어 · English) ──────────────────────────────
  // 바꾸면 바로 저장하고 설정 창을 닫는다. main.ts가 언어 변경을 감지해 현재 화면을 다시 그린다.
  const languageSelect = h("select", {
    id: "settings-language",
    class: "input input--compact",
    attrs: { "data-testid": "settings-language" },
    on: {
      change: () => {
        const language: Language = languageSelect.value === "en" ? "en" : "ko";
        if (language === store.getState().settings.language) return;
        store.updateSettings({ language });
        handle.close();
      },
    },
  }) as HTMLSelectElement;
  languageSelect.append(
    h("option", { value: "ko", text: "한국어" }),
    h("option", { value: "en", text: "English" }),
  );
  languageSelect.value = current.language;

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

  // ── 오프라인용 글꼴 미리 받기 ────────────────────────────
  const fontMegabytes = (totalFontBytes() / (1024 * 1024)).toFixed(1);
  const offlineStatus = h("p", {
    class: "field__hint",
    attrs: { "aria-live": "polite", "data-testid": "offline-font-status" },
    text: L("준비 상태를 확인하는 중…", "Checking offline font status…"),
  });
  const offlineBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("오프라인용 글꼴 미리 받기", "Download fonts for offline use"),
    attrs: { "data-testid": "prepare-offline-fonts" },
  });
  let preparingFonts = false;
  const readyText = (total: number) =>
    L(
      `글꼴 ${total}종이 모두 준비됐어요. 오프라인에서도 다른 글꼴로 바꿀 수 있어요.`,
      `All ${total} fonts are ready. You can switch fonts even offline.`,
    );
  const idleLabel = () => L("오프라인용 글꼴 미리 받기", "Download fonts for offline use");
  const doneLabel = () => L("오프라인용 글꼴 준비 완료", "Offline fonts ready");
  const refreshOfflineStatus = async () => {
    const status = await getOfflineFontStatus();
    if (status.ready >= status.total) {
      offlineStatus.textContent = readyText(status.total);
      offlineBtn.disabled = true;
      offlineBtn.textContent = doneLabel();
    } else {
      offlineStatus.textContent = L(
        `${status.ready} / ${status.total} 준비됨 · 약 ${fontMegabytes}MB`,
        `${status.ready} / ${status.total} ready · about ${fontMegabytes} MB`,
      );
      offlineBtn.disabled = preparingFonts;
      offlineBtn.textContent = idleLabel();
    }
  };
  offlineBtn.addEventListener("click", () => {
    if (preparingFonts) return;
    preparingFonts = true;
    offlineBtn.disabled = true;
    offlineBtn.textContent = L("글꼴 받는 중…", "Downloading fonts…");
    offlineStatus.textContent = L("글꼴을 받는 중…", "Downloading fonts…");
    void prepareOfflineFonts((done, total) => {
      offlineStatus.textContent = L(
        `글꼴을 받는 중… (${done} / ${total})`,
        `Downloading fonts… (${done} / ${total})`,
      );
    }).then((result) => {
      preparingFonts = false;
      if (result.ok) {
        offlineStatus.textContent = readyText(result.total);
        offlineBtn.disabled = true;
        offlineBtn.textContent = doneLabel();
      } else {
        offlineStatus.textContent = L(
          `일부 글꼴을 받지 못했어요. (${result.ready} / ${result.total}) 인터넷 연결을 확인하고 다시 시도해 주세요.`,
          `Some fonts could not be downloaded. (${result.ready} / ${result.total}) Check your connection and try again.`,
        );
        offlineBtn.disabled = false;
        offlineBtn.textContent = idleLabel();
      }
    });
  });

  const content = h(
    "div",
    { class: "settings" },
    h(
      "div",
      { class: "field-group" },
      h("label", { class: "settings__group-title", for: "settings-language", text: L("언어", "Language") }),
      h(
        "p",
        {
          class: "field__hint",
          text: L(
            "화면과 이름 후보, 템플릿 문구를 한국어 또는 English로 보여 줘요. 이미 만든 브랜드의 이름은 바뀌지 않아요.",
            "Show the screens, name ideas, and template text in Korean or English. Names you already made stay the same.",
          ),
        },
      ),
      h("div", { class: "modal__inline-actions" }, languageSelect),
    ),
    h(
      "fieldset",
      { class: "field-group" },
      h("legend", { text: L("글자 크기", "Text size") }),
      h("div", { class: "choice-row" }, fontRadios),
      h("p", {
        class: "field__hint",
        text: L(
          "앱 화면의 글자를 보통 또는 크게 보여 줘요.",
          "Show the app text in Normal or Large size.",
        ),
      }),
    ),
    h(
      "div",
      { class: "field-group" },
      h(
        "label",
        { class: "check-row", for: "settings-reduced-motion" },
        motionInput,
        h("span", { text: L("움직임 줄이기", "Reduce motion") }),
      ),
      h("p", {
        class: "field__hint",
        text: L(
          "템플릿 전환과 알림 움직임을 줄여요. 기기에서 ‘동작 줄이기’를 켰다면 자동으로 줄어요.",
          "Reduce template transitions and toast animations. This also follows your device’s Reduce Motion setting.",
        ),
      }),
    ),
    h(
      "div",
      { class: "field-group" },
      h(
        "label",
        { class: "check-row", for: "settings-contrast-warnings" },
        warningInput,
        h("span", { text: L("대비 경고 보여 주기", "Show contrast warnings") }),
      ),
      h("p", {
        class: "field__hint",
        text: L(
          "끄면 대비 경고 배너와 저장 전 확인 창이 나오지 않아요.",
          "When off, contrast banners and pre-export checks are hidden.",
        ),
      }),
    ),
    h(
      "div",
      { class: "field-group" },
      h("p", { class: "settings__group-title", text: L("오프라인 사용", "Offline use") }),
      h("p", {
        class: "field__hint",
        text: L(
          `편집 화면에서 쓴 글꼴만 오프라인에 저장돼요. 아래 버튼으로 OFL 글꼴을 미리 받아 두면(약 ${fontMegabytes}MB) 오프라인에서도 다른 글꼴로 바꿀 수 있어요.`,
          `Only fonts you have used are saved for offline use. Use the button below to download all OFL fonts ahead of time (about ${fontMegabytes} MB) so you can switch fonts offline.`,
        ),
      }),
      h("div", { class: "modal__inline-actions" }, offlineBtn),
      offlineStatus,
    ),
    h("p", {
      class: "field__hint",
      text: L("설정은 이 기기에만 저장돼요.", "Settings are saved on this device only."),
    }),
  );
  void refreshOfflineStatus();

  // 체크박스 상태를 저장소 변화와 동기화 (다른 곳에서 바뀌는 경우는 없지만 안전하게)
  const unsubscribe = store.subscribe((state) => {
    setChecked(motionInput, state.settings.reducedMotion);
    setChecked(warningInput, state.settings.contrastWarnings);
  });

  const handle: ModalHandle = openModal({
    title: L("설정", "Settings"),
    content,
    size: "sm",
    buttons: [{ label: L("닫기", "Close"), variant: "primary" }],
    onClose: unsubscribe,
  });
}
