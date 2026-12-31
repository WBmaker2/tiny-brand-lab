import { L } from "../i18n/lang";
import { appLogoSvg } from "./app-logo";
import { h, type Child } from "./dom";

export type HeaderOptions = {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  title: string;
  /** 제목 요소를 나중에 바꿀 수 있게 돌려받고 싶을 때 사용 */
  actions?: Child[];
  actionsLabel?: string;
};

export function createHeader(options: HeaderOptions): { el: HTMLElement; titleEl: HTMLElement; actionsEl: HTMLElement } {
  const titleEl = h("h1", { class: "app-header__title", text: options.title });
  const titleBlock = h(
    "div",
    { class: "app-header__titles" },
    options.eyebrow ? h("p", { class: "app-header__eyebrow", text: options.eyebrow }) : null,
    titleEl,
  );
  const brandMark = h(
    "span",
    { class: "app-header__mark" },
    appLogoSvg(32),
  );
  const left = h(
    "div",
    { class: "app-header__left" },
    options.backHref
      ? h("a", {
          class: "btn btn--ghost btn--sm app-header__back",
          href: options.backHref,
          text: `← ${options.backLabel ?? L("뒤로", "Back")}`,
        })
      : null,
    brandMark,
    titleBlock,
  );
  const actionsEl = h("div", {
    class: "app-header__actions",
    attrs: options.actionsLabel ? { "aria-label": options.actionsLabel } : undefined,
  });
  if (options.actions) {
    for (const action of options.actions) {
      if (action instanceof Node) actionsEl.appendChild(action);
      else if (typeof action === "string") actionsEl.appendChild(document.createTextNode(action));
    }
  }
  const el = h("header", { class: "app-header" }, h("div", { class: "app-header__inner" }, left, actionsEl));
  return { el, titleEl, actionsEl };
}
