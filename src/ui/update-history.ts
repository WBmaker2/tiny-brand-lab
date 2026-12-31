import raw from "../../docs/UPDATELOG.md?raw";
import { L } from "../i18n/lang";
import { h } from "./dom";
import { renderMarkdownLite } from "./markdown";
import { openModal } from "./modal";

/** 업데이트 내역 모달: docs/UPDATELOG.md를 날짜별로 보여 준다 (D12) */
export function openUpdateHistoryDialog(): void {
  openModal({
    title: L("업데이트 내역", "Update history"),
    size: "lg",
    content: h("div", { class: "md-body" }, renderMarkdownLite(raw)),
    buttons: [{ label: L("닫기", "Close"), variant: "primary" }],
  });
}
