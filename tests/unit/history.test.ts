import { describe, expect, it } from "vitest";
import {
  canRedo,
  canUndo,
  createHistory,
  HISTORY_LIMIT,
  pushHistory,
  redoHistory,
  undoHistory,
} from "../../src/domain/history";

describe("history (되돌리기·다시 실행)", () => {
  it("처음에는 되돌리기·다시 실행이 모두 비어 있다", () => {
    const h = createHistory<string>();
    expect(canUndo(h)).toBe(false);
    expect(canRedo(h)).toBe(false);
    expect(undoHistory(h, "now")).toBeNull();
    expect(redoHistory(h, "now")).toBeNull();
    expect(h.limit).toBe(HISTORY_LIMIT);
  });

  it("push → undo → redo가 순서대로 동작한다", () => {
    let h = createHistory<string>();
    h = pushHistory(h, "A"); // A → B
    h = pushHistory(h, "B"); // B → C
    expect(canUndo(h)).toBe(true);
    expect(canRedo(h)).toBe(false);

    const undo1 = undoHistory(h, "C");
    expect(undo1?.snapshot).toBe("B");
    h = undo1!.history;
    expect(canRedo(h)).toBe(true);

    const undo2 = undoHistory(h, "B");
    expect(undo2?.snapshot).toBe("A");
    h = undo2!.history;
    expect(canUndo(h)).toBe(false);

    const redo1 = redoHistory(h, "A");
    expect(redo1?.snapshot).toBe("B");
    h = redo1!.history;
    const redo2 = redoHistory(h, "B");
    expect(redo2?.snapshot).toBe("C");
    h = redo2!.history;
    expect(canRedo(h)).toBe(false);
  });

  it("되돌리기 뒤 새 변경을 하면 다시 실행 스택이 비워진다", () => {
    let h = createHistory<string>();
    h = pushHistory(h, "A");
    h = pushHistory(h, "B");
    const undo = undoHistory(h, "C");
    h = undo!.history;
    expect(canRedo(h)).toBe(true);
    h = pushHistory(h, "B");
    expect(canRedo(h)).toBe(false);
    expect(h.past).toEqual(["A", "B"]);
  });

  it("스택은 limit개까지만 유지한다", () => {
    let h = createHistory<number>(3);
    for (let i = 0; i < 10; i += 1) h = pushHistory(h, i);
    expect(h.past).toEqual([7, 8, 9]);
    const undo = undoHistory(h, 10);
    expect(undo?.snapshot).toBe(9);
    expect(undo?.history.past).toEqual([7, 8]);
    expect(undo?.history.future).toEqual([10]);
  });

  it("limit은 최소 1로 보정한다", () => {
    expect(createHistory<number>(0).limit).toBe(1);
    expect(createHistory<number>(-5).limit).toBe(1);
  });
});
