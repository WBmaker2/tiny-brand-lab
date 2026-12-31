import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore, DEFAULT_SETTINGS, normalizeSettings, type Store } from "../../src/app/store";
import { createProjectFromDraft, MAX_PROJECTS } from "../../src/domain/brand";
import type { BrandDraft } from "../../src/domain/types";
import { STORAGE_KEYS, type StorageLike } from "../../src/storage/local";

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  failWrites = false;
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error("QuotaExceededError");
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const draft: BrandDraft = { useCase: "classShop", keywords: ["팝콘", "구름"], tone: "cute", variant: 0 };

function makeStore(local = new MemoryStorage(), session = new MemoryStorage(), now = () => 1000): Store {
  const store = createStore({ local, session, now, debounceMs: 500 });
  store.init();
  return store;
}

describe("store 초기화", () => {
  it("빈 저장소면 기본값으로 시작한다", () => {
    const store = makeStore();
    const state = store.getState();
    expect(state.projects).toEqual([]);
    expect(state.currentId).toBeNull();
    expect(state.settings).toEqual(DEFAULT_SETTINGS);
    expect(state.draft).toBeNull();
    expect(state.saveState).toBe("idle");
    expect(state.loadNotice).toBeNull();
  });

  it("저장된 프로젝트·설정·초안·currentId를 복원한다", () => {
    const local = new MemoryStorage();
    const session = new MemoryStorage();
    const first = makeStore(local, session, () => 5000);
    const created = first.createProjectFromDraft(draft, "구름팝", "generated");
    expect(created.ok).toBe(true);
    first.updateSettings({ fontSize: "lg", contrastWarnings: false });
    first.saveDraft({ ...draft, variant: 2 });
    first.flush();

    const second = makeStore(local, session);
    const state = second.getState();
    expect(state.projects).toHaveLength(1);
    expect(state.projects[0].name).toBe("구름팝");
    expect(state.currentId).toBe(state.projects[0].id);
    expect(state.settings).toEqual({ fontSize: "lg", reducedMotion: false, contrastWarnings: false, language: "ko" });
    expect(state.draft).toEqual({ ...draft, variant: 2 });
  });

  it("저장된 JSON이 망가졌으면 안내 문구를 남기고 빈 목록으로 시작한다", () => {
    const local = new MemoryStorage();
    local.setItem(STORAGE_KEYS.projects, "{broken");
    const store = makeStore(local);
    expect(store.getState().projects).toEqual([]);
    expect(store.getState().loadNotice).toContain("읽지 못했어요");
    store.dismissLoadNotice();
    expect(store.getState().loadNotice).toBeNull();
  });

  it("잘못된 항목이 섞인 목록은 건너뛰고 안내한다", () => {
    const local = new MemoryStorage();
    local.setItem(
      STORAGE_KEYS.projects,
      JSON.stringify([{ id: "b-1", name: "구름팝" }, { name: "id 없음" }, null]),
    );
    local.setItem(STORAGE_KEYS.currentId, "b-없음");
    const store = makeStore(local);
    expect(store.getState().projects.map((p) => p.id)).toEqual(["b-1"]);
    expect(store.getState().currentId).toBeNull();
    expect(store.getState().loadNotice).toContain("일부를 읽지 못해");
  });

  it("normalizeSettings는 잘못된 값을 기본값으로 돌린다", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ fontSize: "xl", reducedMotion: "yes", contrastWarnings: 0 })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ fontSize: "md", reducedMotion: true, contrastWarnings: true })).toEqual({
      fontSize: "md",
      reducedMotion: true,
      contrastWarnings: true,
      language: "ko",
    });
    expect(normalizeSettings({ language: "en" }).language).toBe("en");
    expect(normalizeSettings({ language: "fr" }).language).toBe("ko");
  });
});

describe("store 프로젝트 관리", () => {
  let local: MemoryStorage;
  let session: MemoryStorage;
  let store: Store;
  let clock: number;

  beforeEach(() => {
    vi.useFakeTimers();
    local = new MemoryStorage();
    session = new MemoryStorage();
    clock = 1000;
    store = makeStore(local, session, () => clock);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("이름을 확정하면 프로젝트를 저장하고 초안을 지운다", () => {
    store.saveDraft(draft);
    expect(store.getState().draft).toEqual(draft);
    expect(session.getItem(STORAGE_KEYS.draft)).toBeTruthy();

    const result = store.createProjectFromDraft(draft, "구름팝", "generated");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.project.name).toBe("구름팝");
      expect(store.getState().currentId).toBe(result.project.id);
    }
    expect(store.getState().draft).toBeNull();
    expect(session.getItem(STORAGE_KEYS.draft)).toBeNull();
    expect(store.getState().saveState).toBe("pending");
    expect(local.getItem(STORAGE_KEYS.projects)).toBeNull();

    vi.advanceTimersByTime(499);
    expect(local.getItem(STORAGE_KEYS.projects)).toBeNull();
    vi.advanceTimersByTime(1);
    expect(store.getState().saveState).toBe("saved");
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)).toHaveLength(1);
    expect(local.getItem(STORAGE_KEYS.currentId)).toBe((result as { project: { id: string } }).project.id);
  });

  it("변경 후 500ms 디바운스로 한 번만 저장한다", () => {
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    store.flush();
    const id = created.project.id;
    const setItem = vi.spyOn(local, "setItem");

    clock = 2000;
    store.updateProject(id, { slogan: "한입" });
    vi.advanceTimersByTime(300);
    clock = 2300;
    store.updateProject(id, { slogan: "한입, 구름" });
    vi.advanceTimersByTime(300);
    expect(store.getState().saveState).toBe("pending");
    const projectWritesBefore = setItem.mock.calls.filter(([key]) => key === STORAGE_KEYS.projects).length;
    expect(projectWritesBefore).toBe(0);
    vi.advanceTimersByTime(200);
    const projectWrites = setItem.mock.calls.filter(([key]) => key === STORAGE_KEYS.projects).length;
    expect(projectWrites).toBe(1);
    expect(store.getState().saveState).toBe("saved");
    const saved = JSON.parse(local.getItem(STORAGE_KEYS.projects) as string);
    expect(saved[0].slogan).toBe("한입, 구름");
    expect(saved[0].updatedAt).toBe(2300);
  });

  it("저장에 실패하면 saveState가 error가 되고 메모리 상태는 남는다", () => {
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    store.flush();
    local.failWrites = true;
    store.updateProject(created.project.id, { slogan: "저장 실패해도 남아요" });
    vi.advanceTimersByTime(600);
    expect(store.getState().saveState).toBe("error");
    expect(store.getState().projects[0].slogan).toBe("저장 실패해도 남아요");

    local.failWrites = false;
    store.flush();
    expect(store.getState().saveState).toBe("saved");
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)[0].slogan).toBe("저장 실패해도 남아요");
  });

  it("프로젝트는 10개까지 저장하고 11번째는 가장 오래된 프로젝트를 확인한 뒤 저장한다", () => {
    for (let i = 0; i < MAX_PROJECTS; i += 1) {
      clock = 1000 + i * 100;
      const result = store.createProjectFromDraft(draft, `브랜드${i + 1}`, "custom");
      expect(result.ok).toBe(true);
    }
    store.flush();
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);

    clock = 5000;
    const blocked = store.createProjectFromDraft(draft, "열한번째", "custom");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok && blocked.reason === "limit") {
      expect(blocked.oldest.name).toBe("브랜드1");
    } else {
      throw new Error("limit을 기대했어요");
    }
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);

    const replaced = store.createProjectFromDraft(draft, "열한번째", "custom", { replaceOldest: true });
    expect(replaced.ok).toBe(true);
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);
    const names = store.getState().projects.map((p) => p.name);
    expect(names).toContain("열한번째");
    expect(names).not.toContain("브랜드1");
    expect(names).toContain("브랜드2");
    store.flush();
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)).toHaveLength(MAX_PROJECTS);
  });

  it("복제는 새 ID와 ' 복사' 이름을 만들고, 10개일 때는 확인 후 가장 오래된 것을 바꾼다", () => {
    clock = 1000;
    const first = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!first.ok) throw new Error("create failed");
    store.flush();

    const copy = store.duplicateProject(first.project.id);
    expect(copy.ok).toBe(true);
    if (copy.ok) {
      expect(copy.project.id).not.toBe(first.project.id);
      expect(copy.project.name).toBe("구름팝 복사");
    }
    expect(store.getState().projects).toHaveLength(2);

    expect(store.duplicateProject("없는-id")).toEqual({ ok: false, reason: "missing" });

    // 10개까지 채운다
    while (store.getState().projects.length < MAX_PROJECTS) {
      clock += 100;
      store.duplicateProject(first.project.id);
    }
    store.flush();
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);
    const targetId = store.getState().projects[0].id;
    clock = 9000;
    const limited = store.duplicateProject(targetId);
    expect(limited.ok).toBe(false);
    if (!limited.ok && limited.reason === "limit") {
      expect(store.getState().projects.some((p) => p.id === limited.oldest.id)).toBe(true);
    }
    const forced = store.duplicateProject(targetId, { replaceOldest: true });
    expect(forced.ok).toBe(true);
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);
  });

  it("삭제하면 목록과 currentId에서 빠지고 즉시 저장된다", () => {
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    store.flush();
    store.deleteProject(created.project.id);
    expect(store.getState().projects).toEqual([]);
    expect(store.getState().currentId).toBeNull();
    expect(store.getState().saveState).toBe("saved");
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)).toEqual([]);
    expect(local.getItem(STORAGE_KEYS.currentId)).toBeNull();
  });

  it("전체 초기화는 프로젝트·currentId·초안을 비우고 설정은 남긴다", () => {
    store.updateSettings({ fontSize: "lg" });
    store.saveDraft(draft);
    store.createProjectFromDraft(draft, "구름팝", "generated");
    store.flush();
    store.clearAllProjects();
    expect(store.getState().projects).toEqual([]);
    expect(store.getState().currentId).toBeNull();
    expect(store.getState().draft).toBeNull();
    expect(store.getState().settings.fontSize).toBe("lg");
    expect(session.getItem(STORAGE_KEYS.draft)).toBeNull();
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)).toEqual([]);
  });

  it("setCurrentId는 있는 프로젝트만 받아들인다", () => {
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    store.setCurrentId("없는-id");
    expect(store.getState().currentId).toBe(created.project.id);
    store.setCurrentId(null);
    expect(store.getState().currentId).toBeNull();
  });

  it("구독 해제와 상태 변경 알림이 동작한다", () => {
    let calls = 0;
    const unsubscribe = store.subscribe(() => {
      calls += 1;
    });
    store.createProjectFromDraft(draft, "구름팝", "generated");
    expect(calls).toBeGreaterThan(0);
    const before = calls;
    unsubscribe();
    store.updateSettings({ reducedMotion: true });
    expect(calls).toBe(before);
  });

  it("flush는 대기 중인 저장을 바로 끝낸다", () => {
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    expect(store.getState().saveState).toBe("pending");
    store.flush();
    expect(store.getState().saveState).toBe("saved");
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)).toHaveLength(1);
  });

  it("가격 등 잘못된 patch 값도 도메인에서 정리된다", () => {
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    const updated = store.updateProject(created.project.id, { slogan: "가".repeat(50) });
    expect(updated?.slogan).toHaveLength(30);
    expect(store.updateProject("없는-id", { slogan: "x" })).toBeUndefined();
  });

  it("가져온 프로젝트를 추가하고, 같은 ID면 새 ID를 발급하며, 10개 상한을 지킨다", () => {
    const imported = createProjectFromDraft(draft, "가져온 브랜드", "custom", { now: 1, id: "b-import" });
    const first = store.addImportedProject(imported);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.project.id).toBe("b-import");
      expect(store.getState().currentId).toBe("b-import");
    }
    // 같은 ID를 다시 가져오면 새 ID가 된다
    const second = store.addImportedProject(imported);
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.project.id).not.toBe("b-import");
    expect(store.getState().projects).toHaveLength(2);

    for (let i = 0; i < MAX_PROJECTS - 2; i += 1) {
      clock += 10;
      store.addImportedProject(createProjectFromDraft(draft, `가져온 ${i}`, "custom", { now: clock, id: `b-imp-${i}` }));
    }
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);
    clock = 99999;
    const limited = store.addImportedProject(createProjectFromDraft(draft, "넘침", "custom", { now: 1, id: "b-over" }));
    expect(limited.ok).toBe(false);
    if (!limited.ok) expect(limited.reason).toBe("limit");
    const replaced = store.addImportedProject(
      createProjectFromDraft(draft, "넘침", "custom", { now: 1, id: "b-over" }),
      { replaceOldest: true },
    );
    expect(replaced.ok).toBe(true);
    expect(store.getState().projects).toHaveLength(MAX_PROJECTS);
    expect(store.getState().projects.some((p) => p.id === "b-over")).toBe(true);
  });

  it("restoreProject는 스냅샷 내용으로 되돌리고 id·createdAt은 유지한다", () => {
    clock = 1000;
    const created = store.createProjectFromDraft(draft, "구름팝", "generated");
    if (!created.ok) throw new Error("create failed");
    const snapshot = JSON.parse(JSON.stringify(created.project));
    store.flush();
    clock = 2000;
    store.updateProject(created.project.id, { slogan: "바뀐 슬로건", activeTemplate: "menu" });

    clock = 3000;
    const restored = store.restoreProject(created.project.id, snapshot);
    expect(restored).toBeDefined();
    expect(restored?.id).toBe(created.project.id);
    expect(restored?.createdAt).toBe(1000);
    expect(restored?.updatedAt).toBe(3000);
    expect(restored?.slogan).toBe("");
    expect(restored?.activeTemplate).toBe("sign");
    expect(store.restoreProject("없는-id", snapshot)).toBeUndefined();
    vi.advanceTimersByTime(600);
    expect(JSON.parse(local.getItem(STORAGE_KEYS.projects) as string)[0].slogan).toBe("");
  });

  it("replaceAllProjects는 목록을 바꾸고 즉시 저장한다", () => {
    store.createProjectFromDraft(draft, "기존 브랜드", "generated");
    store.flush();
    const incoming = [
      createProjectFromDraft(draft, "가져온 하나", "custom", { now: 1, id: "imp-1" }),
      createProjectFromDraft(draft, "가져온 둘", "custom", { now: 2, id: "imp-2" }),
    ];
    const replaced = store.replaceAllProjects(incoming);
    expect(replaced).toHaveLength(2);
    expect(store.getState().projects.map((p) => p.name)).toEqual(["가져온 하나", "가져온 둘"]);
    expect(store.getState().currentId).toBe("imp-1");
    expect(store.getState().saveState).toBe("saved");
    const saved = JSON.parse(local.getItem(STORAGE_KEYS.projects) as string);
    expect(saved).toHaveLength(2);
    expect(saved[0].name).toBe("가져온 하나");
    // 잘못된 항목은 걸러진다
    const filtered = store.replaceAllProjects([null as never, incoming[0]]);
    expect(filtered).toHaveLength(1);
  });

  it("저장소가 null이어도 메모리에서 동작한다", () => {
    const memoryOnly = createStore({ local: null, session: null, now: () => 1000 });
    memoryOnly.init();
    memoryOnly.saveDraft(draft);
    const result = memoryOnly.createProjectFromDraft(draft, "구름팝", "generated");
    expect(result.ok).toBe(true);
    memoryOnly.flush();
    expect(memoryOnly.getState().saveState).toBe("error");
    expect(memoryOnly.getState().projects).toHaveLength(1);

    // 저장소를 흉내 낸 객체로 초기 상태를 직접 확인
    const seeded = createProjectFromDraft(draft, "별그림 공방", "custom", { now: 1, id: "b-1" });
    expect(seeded.name).toBe("별그림 공방");
  });
});
