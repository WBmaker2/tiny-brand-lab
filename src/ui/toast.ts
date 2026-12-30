import { h } from "./dom";

/** 화면 아래에 잠깐 뜨는 알림. #toast-root의 aria-live로 스크린리더에도 읽힌다 */

const MAX_TOASTS = 3;
const timers = new WeakMap<HTMLElement, number>();

export function showToast(
  message: string,
  options: { tone?: "info" | "success" | "error"; duration?: number } = {},
): void {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const tone = options.tone ?? "info";
  const duration = options.duration ?? (tone === "error" ? 6000 : 4200);

  const toast = h("div", {
    class: `toast toast--${tone}`,
    text: message,
  });
  root.appendChild(toast);

  while (root.children.length > MAX_TOASTS) {
    const first = root.firstElementChild as HTMLElement | null;
    if (!first) break;
    const timer = timers.get(first);
    if (timer) window.clearTimeout(timer);
    first.remove();
  }

  const remove = () => {
    toast.classList.add("toast--leaving");
    const hideTimer = window.setTimeout(() => toast.remove(), 180);
    timers.set(toast, hideTimer);
  };
  const timer = window.setTimeout(remove, duration);
  timers.set(toast, timer);
  toast.addEventListener("click", () => {
    window.clearTimeout(timer);
    toast.remove();
  });
}
