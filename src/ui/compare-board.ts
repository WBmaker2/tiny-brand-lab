import type { Store } from "../app/store";
import type { BrandProject } from "../domain/types";
import { printCompareSheet } from "../export/compare-print";
import { L } from "../i18n/lang";
import { renderCompareTile } from "../render/compare-tile";
import { h, replaceChildren } from "./dom";
import { alertDialog, openModal } from "./modal";
import { showToast } from "./toast";

const MAX_COMPARE = 4;
const MIN_COMPARE = 2;
/** 비교 보드 타일 크기 (대화상자 기준, 2열) */
const SCREEN_TILE_WIDTH = 300;

/**
 * 모둠 비교 보드: 브랜드 2~4개를 골라 간판·팔레트·폰트·슬로건을 나란히 비교하고
 * A4 한 장으로 인쇄한다.
 */
export function openCompareBoard(store: Store): void {
  const projects = [...store.getState().projects].sort((a, b) => b.updatedAt - a.updatedAt);
  if (projects.length < MIN_COMPARE) {
    void alertDialog({
      title: L("비교할 브랜드가 부족해요", "Not enough brands to compare"),
      message: L(
        `모둠 비교 보드는 브랜드가 ${MIN_COMPARE}개 이상 있어야 만들 수 있어요. 브랜드를 하나 더 만든 뒤 다시 열어 주세요.`,
        `The group comparison board needs at least ${MIN_COMPARE} brands. Create one more brand and open it again.`,
      ),
      okLabel: L("확인", "OK"),
    });
    return;
  }

  const selected = new Set<string>(projects.slice(0, Math.min(2, projects.length)).map((p) => p.id));
  const grid = h("div", { class: "compare-grid", attrs: { "data-testid": "compare-grid" } });
  const countEl = h("p", { class: "compare-count", attrs: { "aria-live": "polite" } });
  const printBtn = h("button", {
    type: "button",
    class: "btn btn--primary btn--sm",
    text: L("비교 보드 인쇄 (A4)", "Print comparison board (A4)"),
    attrs: { "data-testid": "print-compare" },
  });

  const selectedProjects = (): BrandProject[] =>
    projects.filter((project) => selected.has(project.id));

  const renderBoard = () => {
    const chosen = selectedProjects();
    countEl.textContent = L(
      `${chosen.length} / ${MAX_COMPARE} 선택됨 · ${MIN_COMPARE}~${MAX_COMPARE}개를 고를 수 있어요`,
      `${chosen.length} / ${MAX_COMPARE} selected · pick ${MIN_COMPARE}–${MAX_COMPARE} brands`,
    );
    printBtn.disabled = chosen.length < MIN_COMPARE;
    replaceChildren(grid);
    if (chosen.length < MIN_COMPARE) {
      grid.appendChild(
        h("p", {
          class: "compare-empty",
          text: L(
            `비교할 브랜드를 ${MIN_COMPARE}개 이상 골라 주세요.`,
            `Pick at least ${MIN_COMPARE} brands to compare.`,
          ),
        }),
      );
      return;
    }
    for (const project of chosen) grid.appendChild(renderCompareTile(project, SCREEN_TILE_WIDTH));
  };

  const picker = h(
    "div",
    { class: "compare-picker", attrs: { role: "group", "aria-label": L("비교할 브랜드 고르기", "Choose brands to compare") } },
    projects.map((project) => {
      const checkbox = h("input", {
        type: "checkbox",
        checked: selected.has(project.id),
        on: {
          change: () => {
            if (checkbox.checked) {
              if (selected.size >= MAX_COMPARE) {
                checkbox.checked = false;
                showToast(
                  L(
                    `비교 보드는 ${MAX_COMPARE}개까지 고를 수 있어요. 하나를 먼저 빼 주세요.`,
                    `You can pick up to ${MAX_COMPARE} brands for the comparison board. Remove one first.`,
                  ),
                );
                return;
              }
              selected.add(project.id);
            } else {
              selected.delete(project.id);
            }
            renderBoard();
          },
        },
      });
      return h(
        "label",
        { class: "compare-option", attrs: { "data-project-id": project.id } },
        checkbox,
        h("span", { class: "compare-option__name", text: project.name }),
      );
    }),
  );

  printBtn.addEventListener("click", () => {
    const chosen = selectedProjects();
    if (chosen.length < MIN_COMPARE) return;
    void printCompareSheet(chosen)
      .then(() => {
        showToast(
          L(
            "비교 보드를 인쇄 창으로 열었어요. (A4 세로 1장)",
            "Opened the comparison board in the print dialog. (1 A4 portrait page)",
          ),
          { tone: "success" },
        );
      })
      .catch((error) => {
        console.error(error);
        showToast(
          L(
            "인쇄 창을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.",
            "Couldn't open the print dialog. Please try again in a moment.",
          ),
          { tone: "error" },
        );
      });
  });

  renderBoard();

  openModal({
    title: L("모둠 비교 보드", "Group comparison board"),
    size: "xl",
    className: "modal--compare",
    content: h(
      "div",
      { class: "compare-board" },
      h("p", {
        class: "field__hint",
        text: L(
          `비교할 브랜드 ${MIN_COMPARE}~${MAX_COMPARE}개를 고르면 간판·팔레트·폰트·슬로건을 나란히 보여 줘요.`,
          `Pick ${MIN_COMPARE}–${MAX_COMPARE} brands to compare their signs, palettes, fonts, and slogans side by side.`,
        ),
      }),
      picker,
      h("div", { class: "compare-board__bar" }, countEl, printBtn),
      grid,
    ),
    buttons: [{ label: L("닫기", "Close"), variant: "ghost" }],
  });
}
