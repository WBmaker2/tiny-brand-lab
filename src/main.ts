import "./styles/main.css";
import "./styles/print.css";
import { navigate, parseRoute, replaceNavigate, type AppContext } from "./app/router";
import { getStore } from "./app/store";
import type { Settings } from "./domain/types";
import { h, replaceChildren } from "./ui/dom";
import { createHeader } from "./ui/header";
import { mountHome } from "./ui/home";
import { mountKit } from "./ui/kit-editor";
import { mountNames } from "./ui/name-candidates";
import { mountSetup } from "./ui/setup-form";

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("#app를 찾지 못했어요.");
const root: HTMLElement = rootElement;

const store = getStore();
const ctx: AppContext = { store, navigate, replaceNavigate };

// ── 설정(글자 크기·움직임 줄이기)을 문서에 반영 ─────────────
const reducedMotionQuery =
  typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

function applySettings(settings: Settings): void {
  const html = document.documentElement;
  html.dataset.fontSize = settings.fontSize;
  html.dataset.reducedMotion =
    settings.reducedMotion || (reducedMotionQuery?.matches ?? false) ? "true" : "false";
}

applySettings(store.getState().settings);
store.subscribe((state) => applySettings(state.settings));
reducedMotionQuery?.addEventListener?.("change", () => applySettings(store.getState().settings));

// ── 화면 라우팅 ───────────────────────────────────────────
function mountNotFound(): () => void {
  const header = createHeader({ backHref: "#/home", backLabel: "홈", title: "페이지를 찾지 못했어요" });
  const main = h(
    "main",
    { id: "main", class: "home", tabindex: -1 },
    h(
      "div",
      { class: "empty-state" },
      h("p", { class: "empty-state__title", text: "이 화면은 없어요" }),
      h("p", { text: "주소가 바뀌었거나 잘못된 주소예요. 홈으로 돌아가 다시 시작해 주세요." }),
      h("a", { class: "btn btn--primary", href: "#/home", text: "홈으로 가기" }),
    ),
  );
  replaceChildren(root, h("div", { class: "screen" }, header.el, main));
  return () => undefined;
}

let cleanup: (() => void) | null = null;
let rendering = false;
let pendingRender = false;

function renderRoute(): void {
  if (rendering) {
    pendingRender = true;
    return;
  }
  rendering = true;
  if (cleanup) {
    try {
      cleanup();
    } catch (error) {
      console.error(error);
    }
    cleanup = null;
  }
  const route = parseRoute(window.location.hash);
  while (root.firstChild) root.removeChild(root.firstChild);

  let result: (() => void) | void;
  switch (route.name) {
    case "home":
      result = mountHome(root, ctx);
      break;
    case "setup":
      result = mountSetup(root, ctx);
      break;
    case "names":
      result = mountNames(root, ctx);
      break;
    case "kit":
      result = mountKit(root, ctx, route.id);
      break;
    default:
      result = mountNotFound();
  }
  cleanup = typeof result === "function" ? result : null;
  rendering = false;
  window.scrollTo(0, 0);

  if (pendingRender) {
    pendingRender = false;
    queueMicrotask(renderRoute);
  }
}

window.addEventListener("hashchange", renderRoute);

// 저장을 놓치지 않도록 페이지를 떠날 때 바로 저장한다
window.addEventListener("pagehide", () => store.flush());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") store.flush();
});

renderRoute();
