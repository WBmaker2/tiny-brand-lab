import { h } from "./dom";

/**
 * 저장소 문서(UPDATELOG.md, LICENSES.md)를 화면에 보여 주기 위한 아주 작은 마크다운 해석기.
 * 제목(#~###), 목록(-, 들여쓰기 1단계), 문단, **굵게**, `코드`만 다룬다.
 * 모든 글자는 textContent로만 넣는다.
 */

function appendInline(parent: Node, text: string): void {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      parent.appendChild(h("strong", { text: part.slice(2, -2) }));
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      parent.appendChild(h("code", { text: part.slice(1, -1) }));
    } else {
      parent.appendChild(document.createTextNode(part));
    }
  }
}

export function renderMarkdownLite(markdown: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: HTMLUListElement | null = null;
  let nestedList: HTMLUListElement | null = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const p = h("p");
    appendInline(p, paragraph.join(" "));
    fragment.appendChild(p);
    paragraph = [];
  };
  const closeList = () => {
    list = null;
    nestedList = null;
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      closeList();
      const level = Math.min(4, heading[1].length + 1);
      const node = h(`h${level}` as "h2" | "h3" | "h4", { class: "md-heading" });
      appendInline(node, heading[2]);
      fragment.appendChild(node);
      continue;
    }
    const bullet = /^(\s*)-\s+(.*)$/.exec(line);
    if (bullet) {
      flushParagraph();
      const depth = Math.floor(bullet[1].length / 2);
      const li = h("li");
      appendInline(li, bullet[2]);
      if (depth === 0 || !list) {
        list = h("ul", { class: "md-list" });
        fragment.appendChild(list);
        nestedList = null;
        list.appendChild(li);
      } else {
        const previousLi = list.lastElementChild;
        if (previousLi) {
          if (!nestedList) {
            nestedList = h("ul", { class: "md-list md-list--nested" });
            previousLi.appendChild(nestedList);
          }
          nestedList.appendChild(li);
        }
      }
      continue;
    }
    // 숫자 목록·표 구분선 등은 문단으로 이어 붙인다
    closeList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  return fragment;
}
