import type { Store } from "./store";

export type AppContext = {
  store: Store;
  navigate: (path: string) => void;
  replaceNavigate: (path: string) => void;
};

export type Route =
  | { name: "home" }
  | { name: "setup" }
  | { name: "names" }
  | { name: "kit"; id: string }
  | { name: "notFound" };

/** 해시 경로를 화면 이름으로 바꾼다: #/home, #/setup, #/names, #/kit/:id */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, "");
  const parts = path.split("/").filter((part) => part.length > 0);
  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "home" && parts.length === 1) return { name: "home" };
  if (parts[0] === "setup" && parts.length === 1) return { name: "setup" };
  if (parts[0] === "names" && parts.length === 1) return { name: "names" };
  if (parts[0] === "kit" && parts.length === 2) {
    try {
      return { name: "kit", id: decodeURIComponent(parts[1]) };
    } catch {
      return { name: "notFound" };
    }
  }
  return { name: "notFound" };
}

export function navigate(path: string): void {
  const target = path.startsWith("#") ? path : `#${path}`;
  if (window.location.hash === target) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  window.location.hash = target;
}

export function replaceNavigate(path: string): void {
  const target = path.startsWith("#") ? path : `#${path}`;
  window.history.replaceState(null, "", target);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
