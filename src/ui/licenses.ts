import { h } from "./dom";
import { renderMarkdownLite } from "./markdown";
import { openModal } from "./modal";

/** 라이선스 대화상자: docs/LICENSES.md를 빌드 시 글 그대로 불러와 보여 준다 */
export function openLicensesDialog(): void {
  const handle = openModal({
    title: "라이선스",
    size: "lg",
    content: h("p", { class: "modal__message", text: "라이선스 문서를 불러오는 중…" }),
    buttons: [{ label: "닫기", variant: "primary" }],
  });

  import("../../docs/LICENSES.md?raw")
    .then(({ default: raw }) => {
      handle.setContent(h("div", { class: "md-body" }, renderMarkdownLite(raw)));
    })
    .catch(() => {
      handle.setContent(
        h("p", {
          class: "modal__message",
          text: "라이선스 문서를 불러오지 못했어요. 저장소의 docs/LICENSES.md와 public/fonts 폴더의 OFL.txt를 확인해 주세요.",
        }),
      );
    });
}
