/** 작은 DOM 도우미. 화면 코드가 반복되는 createElement/appendChild를 줄인다. */

export type Child = Node | string | number | null | undefined | false | Child[];
export type Props = Record<string, unknown>;

const BOOLEAN_PROPS = new Set([
  "disabled",
  "hidden",
  "open",
  "required",
  "checked",
  "selected",
  "readOnly",
  "multiple",
  "autofocus",
]);

function appendChild(parent: Node, child: Child): void {
  if (child === null || child === undefined || child === false) return;
  if (Array.isArray(child)) {
    for (const item of child) appendChild(parent, item);
    return;
  }
  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }
  parent.appendChild(document.createTextNode(String(child)));
}

export function append(parent: Node, ...children: Child[]): void {
  for (const child of children) appendChild(parent, child);
}

/**
 * 요소를 만든다.
 * - class, text, style(객체), dataset(객체), attrs(속성 객체)
 * - on: { click: handler } 형태의 이벤트
 * - 그 밖의 키는 DOM 속성이 있으면 속성으로, 없으면 setAttribute로 넣는다.
 * - html은 내장 데이터(아이콘 경로)에만 쓴다. 사용자 입력은 text로만 넣는다.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") {
      if (value) node.className = String(value);
      continue;
    }
    if (key === "text") {
      if (value !== null && value !== undefined) node.textContent = String(value);
      continue;
    }
    if (key === "html") {
      if (typeof value === "string") node.innerHTML = value;
      continue;
    }
    if (key === "style" && value && typeof value === "object") {
      Object.assign(node.style, value as Partial<CSSStyleDeclaration>);
      continue;
    }
    if (key === "dataset" && value && typeof value === "object") {
      Object.assign(node.dataset, value as Record<string, string>);
      continue;
    }
    if (key === "on" && value && typeof value === "object") {
      for (const [eventName, handler] of Object.entries(value as Record<string, EventListener>)) {
        if (typeof handler === "function") node.addEventListener(eventName, handler);
      }
      continue;
    }
    if (key === "attrs" && value && typeof value === "object") {
      for (const [attrName, attrValue] of Object.entries(value as Record<string, unknown>)) {
        if (attrValue === false || attrValue === null || attrValue === undefined) continue;
        node.setAttribute(attrName, attrValue === true ? "" : String(attrValue));
        if (attrName === "value" && "value" in node) {
          (node as unknown as { value: string }).value = String(attrValue);
        }
      }
      continue;
    }
    if (value === undefined || value === null) continue;
    if (BOOLEAN_PROPS.has(key)) {
      const record = node as unknown as Record<string, unknown>;
      try {
        record[key] = Boolean(value);
      } catch {
        if (value) node.setAttribute(key, "");
      }
      continue;
    }
    if (key in node && typeof value !== "object") {
      try {
        (node as unknown as Record<string, unknown>)[key] = value;
        continue;
      } catch {
        // 아래 setAttribute로 대신 넣는다
      }
    }
    if (value === false) continue;
    node.setAttribute(key, value === true ? "" : String(value));
  }
  append(node, ...children);
  return node;
}

/** 자식 요소를 모두 지운다 */
export function clear(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/** 내용을 새 자식으로 바꾼다 */
export function replaceChildren(node: Element, ...children: Child[]): void {
  clear(node);
  append(node, ...children);
}

/** 값이 다를 때만 넣는다 (입력 중 커서가 튀지 않게) */
export function setInputValue(
  input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
): void {
  if (input.value !== value) input.value = value;
}

export function setChecked(input: HTMLInputElement, checked: boolean): void {
  if (input.checked !== checked) input.checked = checked;
}

/** 한글·영문·숫자·공백만 남긴 이름 입력값 (길이는 호출부에서 제한) */
export function filterNameChars(value: string): string {
  return value.replace(/[^가-힣a-zA-Z0-9 ]/g, "").replace(/\s{2,}/g, " ");
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}
