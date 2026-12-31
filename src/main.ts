import "./styles/main.css";
import "./styles/print.css";
import { navigate, parseRoute, replaceNavigate, type AppContext } from "./app/router";
import { getStore } from "./app/store";
import type { Settings } from "./domain/types";
import { L, setLanguage } from "./i18n/lang";
import { h, replaceChildren } from "./ui/dom";
import { createHeader } from "./ui/header";
import { mountHome } from "./ui/home";
import { mountKit } from "./ui/kit-editor";
import { mountNames } from "./ui/name-candidates";
import { mountSetup } from "./ui/setup-form";

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error("Cannot find #app");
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
  setLanguage(settings.language);
  html.dataset.fontSize = settings.fontSize;
  html.dataset.reducedMotion =
    settings.reducedMotion || (reducedMotionQuery?.matches ?? false) ? "true" : "false";
}

let lastLanguage = store.getState().settings.language;
setLanguage(lastLanguage);
applySettings(store.getState().settings);
store.subscribe((state) => {
  const languageChanged = state.settings.language !== lastLanguage;
  lastLanguage = state.settings.language;
  applySettings(state.settings);
  // 언어가 바뀌면 현재 화면을 새 언어로 다시 그린다 (저장된 브랜드·초안은 그대로).
  if (languageChanged) renderRoute();
});
reducedMotionQuery?.addEventListener?.("change", () => applySettings(store.getState().settings));

// ── 화면 라우팅 ───────────────────────────────────────────
function mountNotFound(): () => void {
  const header = createHeader({
    backHref: "#/home",
    backLabel: L("홈", "Home"),
    title: L("페이지를 찾지 못했어요", "Page not found"),
  });
  const main = h(
    "main",
    { id: "main", class: "home", tabindex: -1 },
    h(
      "div",
      { class: "empty-state" },
      h("p", { class: "empty-state__title", text: L("이 화면은 없어요", "This page is not here") }),
      h("p", {
        text: L(
          "주소가 바뀌었거나 잘못된 주소예요. 홈으로 돌아가 다시 시작해 주세요.",
          "The address may have changed or is incorrect. Go back home and start again.",
        ),
      }),
      h("a", { class: "btn btn--primary", href: "#/home", text: L("홈으로 가기", "Go home") }),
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
  if (route.name !== "kit") {
    document.title = L("브랜드 간판 연구소", "Tiny Brand Lab");
  }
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
