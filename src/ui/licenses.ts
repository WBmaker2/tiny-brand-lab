import { isEnglish, L } from "../i18n/lang";
import { h } from "./dom";
import { renderMarkdownLite } from "./markdown";
import { openModal } from "./modal";

/** 라이선스 대화상자: docs/LICENSES.md를 빌드 시 글 그대로 불러와 보여 준다 */
export function openLicensesDialog(): void {
  const handle = openModal({
    title: L("라이선스", "Licenses"),
    size: "lg",
    content: h("p", { class: "modal__message", text: L("라이선스 문서를 불러오는 중…", "Loading the license document…") }),
    buttons: [{ label: L("닫기", "Close"), variant: "primary" }],
  });

  import("../../docs/LICENSES.md?raw")
    .then(({ default: raw }) => {
      const summary = isEnglish()
        ? h("p", {
            class: "modal__message",
            text: "Summary: All fonts are licensed under the SIL Open Font License 1.1 (OFL). The qrcode-generator and html-to-image libraries are MIT licensed, and the offline cache uses Workbox (MIT). Icons, palettes, patterns, and other brand assets are original works made for this app. The full license document below is in Korean.",
          })
        : null;
      handle.setContent(
        h("div", {}, summary, h("div", { class: "md-body" }, renderMarkdownLite(raw))),
      );
    })
    .catch(() => {
      handle.setContent(
        h("p", {
          class: "modal__message",
          text: L(
            "라이선스 문서를 불러오지 못했어요. 저장소의 docs/LICENSES.md와 public/fonts 폴더의 OFL.txt를 확인해 주세요.",
            "Couldn't load the license document. Check docs/LICENSES.md in the repository and OFL.txt in the public/fonts folder.",
          ),
        }),
      );
    });
}
