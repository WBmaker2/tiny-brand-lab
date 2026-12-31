import { normalizePrice } from "../domain/brand";
import {
  isValidMenuPrice,
  MENU_MAX_ITEMS,
  MENU_MIN_ITEMS,
} from "../domain/templates";
import {
  MENU_CATEGORY_MAX,
  MENU_DESC_MAX,
  MENU_NAME_MAX,
  MENU_NOTE_MAX,
  normalizeWhitespace,
  sliceChars,
} from "../domain/text";
import type { BrandProject, MenuItem } from "../domain/types";
import { L } from "../i18n/lang";
import { h, replaceChildren, setInputValue } from "./dom";
import { createTextField, type TextFieldHandle } from "./fields";
import type { KitControl, KitControlContext } from "./kit-context";
import { createSegmented } from "./segmented";

type FocusTarget =
  | { itemId: string; action: "name" | "up" | "down" | "delete" }
  | { action: "add" };

type RowRefs = {
  name: TextFieldHandle;
  price: TextFieldHandle;
  category: TextFieldHandle;
  description: TextFieldHandle;
  badge: HTMLSelectElement;
  fieldset: HTMLElement;
};

/** 메뉴판 입력: 메뉴 3~8개(이름·가격 필수, 설명·배지 선택), 추가·삭제·순서 변경, 하단 안내문, 배치 변형 */
export function createMenuEditor(ctx: KitControlContext): KitControl {
  const itemsContainer = h("div", { class: "menu-items" });
  const statusLine = h("p", { class: "menu-status", attrs: { "aria-live": "polite" } });
  const rows = new Map<string, RowRefs>();
  let structureKey: string | null = null;
  let pendingFocus: FocusTarget | null = null;

  const patchItem = (itemId: string, patch: Partial<MenuItem>) => {
    const items = ctx.getProject().menuItems.map((item) =>
      item.id === itemId ? { ...item, ...patch } : item,
    );
    ctx.update({ menuItems: items });
  };

  const focusRow = (itemId: string, action: "name" | "up" | "down" | "delete") => {
    // 구조가 바뀐 직후 같은 동작 안에서 바로 포커스를 옮긴다(레이아웃이 흔들리지 않게 preventScroll).
    const refs = rows.get(itemId);
    if (!refs) {
      addBtn.focus({ preventScroll: true });
      return;
    }
    if (action === "name") {
      refs.name.input.focus({ preventScroll: true });
      return;
    }
    const button = refs.fieldset.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
    if (button && !button.disabled) {
      button.focus({ preventScroll: true });
    } else {
      const fallback = refs.fieldset.querySelector<HTMLButtonElement>('[data-action="up"]:not([disabled])');
      (fallback ?? addBtn).focus({ preventScroll: true });
    }
  };

  const moveItem = (index: number, direction: -1 | 1, itemId: string) => {
    const items = [...ctx.getProject().menuItems];
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    pendingFocus = { itemId, action: direction < 0 ? "up" : "down" };
    ctx.update(
      { menuItems: items },
      L(
        `메뉴 ${index + 1}을 ${direction < 0 ? "위" : "아래"}로 옮겼어요. 이제 ${target + 1}번째예요.`,
        `Moved menu item ${index + 1} ${direction < 0 ? "up" : "down"}. It's now in position ${target + 1}.`,
      ),
    );
  };

  const removeItem = (itemId: string, index: number) => {
    const items = ctx.getProject().menuItems.filter((item) => item.id !== itemId);
    pendingFocus = { action: "add" };
    ctx.update(
      { menuItems: items },
      L(`메뉴 ${index + 1}을 삭제했어요. (지금 ${items.length}개)`, `Deleted menu item ${index + 1}. (${items.length} now)`),
    );
  };

  const nextMenuId = (items: MenuItem[]): string => {
    const ids = new Set(items.map((item) => item.id));
    let n = items.length + 1;
    while (ids.has(`menu-${n}`)) n += 1;
    return `menu-${n}`;
  };

  const addBtn = h("button", {
    type: "button",
    class: "btn btn--ghost btn--sm",
    text: L("＋ 메뉴 추가", "＋ Add item"),
    attrs: { "data-testid": "add-menu-item" },
    on: { click: () => addItem() },
  });

  const addItem = () => {
    const items = [...ctx.getProject().menuItems];
    if (items.length >= MENU_MAX_ITEMS) {
      ctx.announce(L(`메뉴는 ${MENU_MAX_ITEMS}개까지 넣을 수 있어요.`, `You can add up to ${MENU_MAX_ITEMS} menu items.`));
      return;
    }
    const id = nextMenuId(items);
    items.push({ id, name: "", category: "", price: "문의", description: "", badge: "" });
    pendingFocus = { itemId: id, action: "name" };
    ctx.update(
      { menuItems: items },
      L(`새 메뉴를 추가했어요. (${items.length}개)`, `Added a menu item. (${items.length} total)`),
    );
  };

  const buildRow = (item: MenuItem, index: number, total: number): { fieldset: HTMLElement; refs: RowRefs } => {
    const fieldset = h("fieldset", {
      class: "menu-item",
      attrs: { "data-item-id": item.id },
    });
    fieldset.appendChild(
      h("legend", { class: "sr-only", text: L(`메뉴 ${index + 1}`, `Menu item ${index + 1}`) }),
    );

    const tools = h(
      "div",
      { class: "menu-item__tools" },
      h("button", {
        type: "button",
        class: "btn btn--ghost btn--xs",
        text: L("↑ 위로", "↑ Up"),
        attrs: {
          "aria-label": L(`${index + 1}번 메뉴 위로 이동`, `Move menu item ${index + 1} up`),
          "data-action": "up",
          disabled: index === 0,
        },
        on: { click: () => moveItem(index, -1, item.id) },
      }),
      h("button", {
        type: "button",
        class: "btn btn--ghost btn--xs",
        text: L("↓ 아래로", "↓ Down"),
        attrs: {
          "aria-label": L(`${index + 1}번 메뉴 아래로 이동`, `Move menu item ${index + 1} down`),
          "data-action": "down",
          disabled: index === total - 1,
        },
        on: { click: () => moveItem(index, 1, item.id) },
      }),
      h("button", {
        type: "button",
        class: "btn btn--ghost btn--xs btn--danger-text",
        text: L("삭제", "Delete"),
        attrs: {
          "aria-label": L(`${index + 1}번 메뉴 삭제`, `Delete menu item ${index + 1}`),
          "data-action": "delete",
        },
        on: { click: () => removeItem(item.id, index) },
      }),
    );
    fieldset.appendChild(
      h(
        "div",
        { class: "menu-item__head" },
        h("span", {
          class: "menu-item__num",
          text: L(`메뉴 ${index + 1}`, `Menu item ${index + 1}`),
          attrs: { "aria-hidden": "true" },
        }),
        tools,
      ),
    );

    // 이름
    let nameField!: TextFieldHandle;
    nameField = createTextField({
      id: `menu-${index + 1}-name`,
      label: L("이름", "Name"),
      value: item.name,
      maxLength: MENU_NAME_MAX,
      placeholder: L("예: 버터팝콘", "e.g. Butter popcorn"),
      showCount: true,
      onInput: (value) => {
        const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), MENU_NAME_MAX);
        if (filtered !== value) nameField.setValue(filtered);
        nameField.setError(null);
        patchItem(item.id, { name: filtered });
      },
      onBlur: (value) => {
        const cleaned = normalizeWhitespace(value);
        nameField.setValue(cleaned);
        if (cleaned !== value) patchItem(item.id, { name: cleaned });
        if (cleaned.length === 0) nameField.setError(L("메뉴 이름을 입력해 주세요.", "Please enter a menu item name."));
        else nameField.setError(null);
      },
    });
    nameField.input.classList.add("menu-item__name-input");

    // 가격
    let priceField!: TextFieldHandle;
    priceField = createTextField({
      id: `menu-${index + 1}-price`,
      label: L("가격", "Price"),
      value: item.price,
      maxLength: 12,
      placeholder: L("숫자 또는 문의", "Number or ‘Ask’"),
      inputMode: "text",
      onInput: (value) => {
        const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), 12);
        if (filtered !== value) priceField.setValue(filtered);
        priceField.setError(null);
        patchItem(item.id, { price: filtered });
      },
      onBlur: (value) => {
        const normalized = normalizePrice(value);
        if (normalized === null) {
          priceField.setError(L("숫자 또는 ‘문의’", "Number or ‘Ask’"));
        } else {
          priceField.setError(null);
          priceField.setValue(normalized);
          if (normalized !== value) patchItem(item.id, { price: normalized });
        }
      },
    });
    priceField.input.classList.add("menu-item__price-input");

    // 분류 (선택)
    let categoryField!: TextFieldHandle;
    categoryField = createTextField({
      id: `menu-${index + 1}-category`,
      label: L("분류 (선택)", "Category (optional)"),
      value: item.category,
      maxLength: MENU_CATEGORY_MAX,
      placeholder: L("예: 음료, 디저트", "e.g. Drinks, Desserts"),
      hint: L(
        "같은 분류가 이어지면 목록형·대표 메뉴 강조형에서 머리글로 묶여요.",
        "Consecutive items with the same category are grouped under a heading in Classic list and Featured item layouts.",
      ),
      onInput: (value) => {
        const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), MENU_CATEGORY_MAX);
        if (filtered !== value) categoryField.setValue(filtered);
        patchItem(item.id, { category: filtered });
      },
      onBlur: (value) => {
        const cleaned = normalizeWhitespace(value);
        if (cleaned !== value) {
          categoryField.setValue(cleaned);
          patchItem(item.id, { category: cleaned });
        }
      },
    });

    // 설명
    let descriptionField!: TextFieldHandle;
    descriptionField = createTextField({
      id: `menu-${index + 1}-desc`,
      label: L("설명 (선택)", "Description (optional)"),
      value: item.description,
      maxLength: MENU_DESC_MAX,
      placeholder: L("한 줄 설명 (선택)", "One-line description (optional)"),
      showCount: true,
      onInput: (value) => {
        const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), MENU_DESC_MAX);
        if (filtered !== value) descriptionField.setValue(filtered);
        patchItem(item.id, { description: filtered });
      },
      onBlur: (value) => {
        const cleaned = normalizeWhitespace(value);
        if (cleaned !== value) {
          descriptionField.setValue(cleaned);
          patchItem(item.id, { description: cleaned });
        }
      },
    });

    // 배지
    const badge = h(
      "select",
      { class: "input", id: `menu-${index + 1}-badge` },
      h("option", { value: "", text: L("없음", "None") }),
      h("option", { value: "추천", text: L("추천", "Pick") }),
      h("option", { value: "인기", text: L("인기", "Hot") }),
    );
    setInputValue(badge, item.badge);
    badge.addEventListener("change", () => {
      const value = badge.value === "추천" || badge.value === "인기" ? badge.value : "";
      patchItem(item.id, { badge: value });
    });
    const badgeField = h(
      "div",
      { class: "field field--badge" },
      h("div", { class: "field__top" }, h("label", { class: "field__label", for: `menu-${index + 1}-badge`, text: L("배지", "Badge") })),
      badge,
    );

    fieldset.appendChild(
      h(
        "div",
        { class: "menu-item__grid" },
        h("div", { class: "menu-item__cell menu-item__cell--name" }, nameField.wrap),
        h("div", { class: "menu-item__cell menu-item__cell--price" }, priceField.wrap),
        badgeField,
        h("div", { class: "menu-item__cell menu-item__cell--category" }, categoryField.wrap),
        h("div", { class: "menu-item__cell menu-item__cell--desc" }, descriptionField.wrap),
      ),
    );

    return {
      fieldset,
      refs: {
        name: nameField,
        price: priceField,
        category: categoryField,
        description: descriptionField,
        badge,
        fieldset,
      },
    };
  };

  const renderItems = (items: MenuItem[]) => {
    const key = items.map((item) => item.id).join("|");
    if (key === structureKey) return false;
    structureKey = key;
    rows.clear();
    replaceChildren(itemsContainer);
    items.forEach((item, index) => {
      const { fieldset, refs } = buildRow(item, index, items.length);
      rows.set(item.id, refs);
      itemsContainer.appendChild(fieldset);
    });
    return true;
  };

  // ── 하단 안내문 ─────────────────────────────────────────
  const noteField = createTextField({
    id: "menu-note",
    label: L("하단 안내문 (선택)", "Footer note (optional)"),
    maxLength: MENU_NOTE_MAX,
    placeholder: L("예: 가격은 사정에 따라 달라질 수 있어요.", "e.g. Prices may change without notice."),
    hint: L("메뉴판 맨 아래에 한 줄로 들어가요. 비워도 돼요.", "Appears as one line at the bottom of the menu. You can leave it blank."),
    showCount: true,
    onInput: (value) => {
      const filtered = sliceChars(value.replace(/[\u0000-\u001F\u007F]/g, ""), MENU_NOTE_MAX);
      if (filtered !== value) noteField.setValue(filtered);
      ctx.update({ menuNote: filtered });
    },
    onBlur: (value) => {
      const cleaned = normalizeWhitespace(value);
      if (cleaned !== value) {
        noteField.setValue(cleaned);
        ctx.update({ menuNote: cleaned });
      }
    },
  });

  // ── 배치 변형 ───────────────────────────────────────────
  const layoutGroup = createSegmented<BrandProject["menuLayout"]>({
    name: "kit-menu-layout",
    label: L("메뉴 배치", "Menu layout"),
    options: [
      { value: "classic", label: L("목록형", "Classic list") },
      { value: "cards", label: L("카드형", "Cards") },
      { value: "feature", label: L("대표 메뉴 강조", "Featured item") },
    ],
    onChange: (value) => ctx.update({ menuLayout: value }),
  });

  const el = h(
    "div",
    { class: "menu-editor" },
    h("p", {
      class: "field__hint",
      text: L(
        "메뉴 이름과 가격은 꼭 넣어 주세요. 분류·설명·배지는 선택이에요. 메뉴판에는 3~8개가 들어가요. 분류는 목록형과 대표 메뉴 강조형에서 머리글로 보여요.",
        "Menu name and price are required; category, description, and badge are optional. A menu holds 3–8 items. Categories appear as headings in Classic list and Featured item layouts.",
      ),
    }),
    itemsContainer,
    statusLine,
    h("div", { class: "menu-editor__add-row" }, addBtn),
    layoutGroup.el,
    noteField.wrap,
  );

  return {
    el,
    sync: (project: BrandProject) => {
      const items = project.menuItems;
      const rebuilt = renderItems(items);
      if (!rebuilt) {
        // 구조가 그대로면 값만 맞춘다
        for (const item of items) {
          const refs = rows.get(item.id);
          if (!refs) continue;
          refs.name.setValue(item.name);
          refs.price.setValue(item.price);
          refs.category.setValue(item.category ?? "");
          refs.description.setValue(item.description);
          setInputValue(refs.badge, item.badge);
          if (normalizeWhitespace(item.name).length > 0) refs.name.setError(null);
          if (isValidMenuPrice(item.price)) refs.price.setError(null);
        }
      } else {
        // 새로 만든 입력의 글자 수 표시를 현재 값에 맞춘다
        for (const item of items) {
          const refs = rows.get(item.id);
          if (!refs) continue;
          refs.name.setValue(item.name);
          refs.price.setValue(item.price);
          refs.category.setValue(item.category ?? "");
          refs.description.setValue(item.description);
          setInputValue(refs.badge, item.badge);
        }
      }
      noteField.setValue(project.menuNote);
      layoutGroup.sync(project.menuLayout);

      const count = items.length;
      addBtn.disabled = count >= MENU_MAX_ITEMS;
      if (count < MENU_MIN_ITEMS) {
        statusLine.textContent = L(
          `메뉴판을 인쇄·저장하려면 메뉴가 ${MENU_MIN_ITEMS}개 이상 필요해요. (지금 ${count}개)`,
          `At least ${MENU_MIN_ITEMS} menu items are needed to print or save the menu. (${count} now)`,
        );
        statusLine.className = "menu-status menu-status--warn";
      } else if (count >= MENU_MAX_ITEMS) {
        statusLine.textContent = L(
          `메뉴 ${count}개 · ${MENU_MAX_ITEMS}개까지 넣을 수 있어요.`,
          `${count} items · up to ${MENU_MAX_ITEMS} allowed.`,
        );
        statusLine.className = "menu-status";
      } else {
        statusLine.textContent = L(
          `메뉴 ${count}개 · 3~8개까지 넣을 수 있어요.`,
          `${count} items · 3–8 items allowed.`,
        );
        statusLine.className = "menu-status";
      }

      if (pendingFocus) {
        const target = pendingFocus;
        pendingFocus = null;
        if (target.action === "add") {
          addBtn.focus({ preventScroll: true });
        } else {
          focusRow(target.itemId, target.action);
        }
      }
    },
  };
}
