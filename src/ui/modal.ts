import { append, h } from "./dom";

/**
 * 대화상자(모달) 공통 처리.
 * role="dialog" aria-modal="true", Esc 닫기, 포커스 트랩·복귀, 배경 클릭 닫기를 지원한다.
 */

export type ModalButton = {
  label: string;
  variant?: "primary" | "ghost" | "danger";
  autofocus?: boolean;
  /** 없으면 클릭 시 자동으로 닫는다. 있으면 close를 직접 호출해 닫는다 */
  action?: (close: () => void) => void;
};

export type ModalContent = Node | ((close: () => void) => Node);

export type ModalOptions = {
  title: string;
  content: ModalContent;
  buttons?: ModalButton[];
  size?: "sm" | "md" | "lg" | "xl";
  /** 바깥 클릭·Esc·× 버튼으로 닫을 수 있는지 (기본 true) */
  dismissible?: boolean;
  onClose?: () => void;
  /** 닫힘 애니메이션 없이 바로 열기 위해 */
  className?: string;
};

export type ModalHandle = {
  close: () => void;
  root: HTMLElement;
  dialog: HTMLElement;
  setContent: (content: ModalContent) => void;
  setTitle: (title: string) => void;
};

type StackEntry = { handle: ModalHandle; dismissible: boolean; close: () => void };

const stack: StackEntry[] = [];
let keydownBound = false;

function focusableIn(root: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled]):not([type='hidden'])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((el) => {
    if (el.hasAttribute("hidden")) return false;
    if (el.closest("[hidden]")) return false;
    return el.offsetParent !== null || el === document.activeElement;
  });
}

function onGlobalKeydown(event: KeyboardEvent): void {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (event.key === "Escape") {
    if (top.dismissible) {
      event.preventDefault();
      event.stopPropagation();
      top.close();
    }
    return;
  }
  if (event.key !== "Tab") return;
  const focusables = focusableIn(top.handle.dialog);
  if (focusables.length === 0) {
    event.preventDefault();
    top.handle.dialog.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (!top.handle.dialog.contains(active)) {
    event.preventDefault();
    first.focus();
    return;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function ensureKeydown(): void {
  if (keydownBound) return;
  document.addEventListener("keydown", onGlobalKeydown, true);
  keydownBound = true;
}

function updateBodyLock(): void {
  document.body.classList.toggle("modal-open", stack.length > 0);
}

let modalSeq = 0;

export function openModal(options: ModalOptions): ModalHandle {
  ensureKeydown();
  const overlay = document.getElementById("overlay-root") ?? document.body;
  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const titleId = `modal-title-${++modalSeq}`;
  const dismissible = options.dismissible !== false;

  const titleEl = h("h2", { class: "modal__title", id: titleId, text: options.title });
  const closeBtn = h(
    "button",
    {
      type: "button",
      class: "modal__close",
      attrs: { "aria-label": "닫기" },
      text: "×",
      on: { click: () => handle.close() },
    },
  );
  const bodyEl = h("div", { class: "modal__body" });
  const footerEl = h("div", { class: "modal__footer" });
  const dialog = h(
    "div",
    {
      class: `modal modal--${options.size ?? "md"}${options.className ? ` ${options.className}` : ""}`,
      attrs: { role: "dialog", "aria-modal": "true", "aria-labelledby": titleId },
      tabindex: -1,
    },
    h("div", { class: "modal__header" }, titleEl, dismissible ? closeBtn : null),
    bodyEl,
    footerEl,
  );
  const root = h("div", { class: "modal-backdrop" }, dialog);

  let closed = false;
  const renderContent = (content: ModalContent) => {
    while (bodyEl.firstChild) bodyEl.removeChild(bodyEl.firstChild);
    append(bodyEl, typeof content === "function" ? content(() => handle.close()) : content);
  };

  const buildButtons = (buttons: ModalButton[]) => {
    while (footerEl.firstChild) footerEl.removeChild(footerEl.firstChild);
    for (const button of buttons) {
      const btn = h("button", {
        type: "button",
        class: `btn btn--${button.variant ?? "ghost"}`,
        text: button.label,
        attrs: button.autofocus ? { "data-autofocus": "true" } : undefined,
        on: {
          click: () => {
            if (button.action) button.action(() => handle.close());
            else handle.close();
          },
        },
      });
      footerEl.appendChild(btn);
    }
    if (!buttons.some((b) => b.autofocus)) {
      const primary = footerEl.querySelector<HTMLButtonElement>(".btn--primary, .btn--danger");
      if (primary) primary.setAttribute("data-autofocus", "true");
    }
  };

  const handle: ModalHandle = {
    root,
    dialog,
    close: () => close(),
    setContent: (content) => {
      renderContent(content);
    },
    setTitle: (title) => {
      titleEl.textContent = title;
    },
  };

  const close = () => {
    if (closed) return;
    closed = true;
    const index = stack.findIndex((entry) => entry.handle === handle);
    if (index >= 0) stack.splice(index, 1);
    root.remove();
    updateBodyLock();
    options.onClose?.();
    if (previouslyFocused && document.contains(previouslyFocused)) {
      try {
        previouslyFocused.focus({ preventScroll: true });
      } catch {
        // 포커스 복귀 실패는 무시
      }
    } else {
      // 포커스를 잃은 경우 앱 본문으로 돌린다
      const app = document.getElementById("app");
      app?.focus?.({ preventScroll: true });
    }
  };

  renderContent(options.content);
  buildButtons(options.buttons ?? []);

  if (dismissible) {
    root.addEventListener("click", (event) => {
      if (event.target === root) handle.close();
    });
  }

  overlay.appendChild(root);
  stack.push({ handle, dismissible, close });
  updateBodyLock();

  // 포커스 옮기기
  const target =
    dialog.querySelector<HTMLElement>("[data-autofocus]") ??
    focusableIn(dialog).find((el) => !el.classList.contains("modal__close")) ??
    focusableIn(dialog)[0] ??
    dialog;
  window.requestAnimationFrame(() => {
    if (!closed) {
      try {
        target.focus({ preventScroll: true });
      } catch {
        // 무시
      }
    }
  });

  return handle;
}

/** 확인/취소 대화상자 → 확인을 누르면 true */
export function confirmDialog(options: {
  title: string;
  message: string | Node;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const content =
      typeof options.message === "string"
        ? h("p", { class: "modal__message", text: options.message })
        : options.message;
    openModal({
      title: options.title,
      content,
      size: "sm",
      onClose: () => finish(false),
      buttons: [
        {
          label: options.cancelLabel ?? "취소",
          variant: "ghost",
          action: (close) => {
            finish(false);
            close();
          },
        },
        {
          label: options.confirmLabel,
          variant: options.danger ? "danger" : "primary",
          autofocus: true,
          action: (close) => {
            finish(true);
            close();
          },
        },
      ],
    });
  });
}

/** 알림 대화상자 (확인 버튼 하나) */
export function alertDialog(options: {
  title: string;
  message: string | Node;
  okLabel?: string;
}): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const contentNode =
      typeof options.message === "string"
        ? h("p", { class: "modal__message", text: options.message })
        : options.message;
    openModal({
      title: options.title,
      content: contentNode,
      size: "sm",
      onClose: finish,
      buttons: [
        {
          label: options.okLabel ?? "확인",
          variant: "primary",
          autofocus: true,
          action: (close) => {
            finish();
            close();
          },
        },
      ],
    });
  });
}
