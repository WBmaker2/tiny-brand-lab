import {
  applyProjectPatch,
  cloneProject,
  createProjectFromDraft as createProjectDomain,
  findOldestProject,
  MAX_PROJECTS,
  newId,
  normalizeProject,
  normalizeProjects,
  type ProjectPatch,
} from "../domain/brand";
import type { BrandDraft, BrandProject, Settings } from "../domain/types";
import {
  getLocalStorage,
  getSessionStorage,
  readJson,
  readRaw,
  removeKey,
  STORAGE_KEYS,
  writeJson,
  writeRaw,
  type StorageLike,
} from "../storage/local";
import { readDraft, writeDraft } from "./draft";

export type SaveState = "idle" | "pending" | "saved" | "error";

export type AppState = {
  projects: BrandProject[];
  currentId: string | null;
  settings: Settings;
  draft: BrandDraft | null;
  saveState: SaveState;
  loadNotice: string | null;
};

export type CreateResult =
  | { ok: true; project: BrandProject }
  | { ok: false; reason: "limit"; oldest: BrandProject };

export type DuplicateResult =
  | { ok: true; project: BrandProject }
  | { ok: false; reason: "limit"; oldest: BrandProject }
  | { ok: false; reason: "missing" };

export const DEFAULT_SETTINGS: Settings = {
  fontSize: "md",
  reducedMotion: false,
  contrastWarnings: true,
  language: "ko",
};

export function normalizeSettings(raw: unknown): Settings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    fontSize: value.fontSize === "lg" ? "lg" : "md",
    reducedMotion: value.reducedMotion === true,
    contrastWarnings: value.contrastWarnings !== false,
    language: value.language === "en" ? "en" : "ko",
  };
}

export type StoreOptions = {
  /** undefined면 window.localStorage, null이면 저장하지 않음 */
  local?: StorageLike | null;
  /** undefined면 window.sessionStorage, null이면 초안을 저장하지 않음 */
  session?: StorageLike | null;
  now?: () => number;
  debounceMs?: number;
};

export type Store = {
  getState: () => AppState;
  subscribe: (listener: (state: AppState) => void) => () => void;
  init: () => void;
  saveDraft: (draft: BrandDraft | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateProject: (id: string, patch: ProjectPatch) => BrandProject | undefined;
  /** 되돌리기: 스냅샷 내용으로 프로젝트를 되돌린다 (id·createdAt 유지, updatedAt 갱신) */
  restoreProject: (id: string, snapshot: BrandProject) => BrandProject | undefined;
  /** 전체 백업 가져오기: 기존 목록을 새 목록으로 바꾼다 */
  replaceAllProjects: (projects: BrandProject[]) => BrandProject[];
  createProjectFromDraft: (
    draft: BrandDraft,
    name: string,
    nameSource: "generated" | "custom",
    options?: { replaceOldest?: boolean },
  ) => CreateResult;
  addImportedProject: (project: BrandProject, options?: { replaceOldest?: boolean }) => CreateResult;
  duplicateProject: (id: string, options?: { replaceOldest?: boolean }) => DuplicateResult;
  deleteProject: (id: string) => void;
  clearAllProjects: () => void;
  setCurrentId: (id: string | null) => void;
  flush: () => void;
  dismissLoadNotice: () => void;
};

export function createStore(options: StoreOptions = {}): Store {
  const local: StorageLike | null = "local" in options ? (options.local ?? null) : getLocalStorage();
  const session: StorageLike | null =
    "session" in options ? (options.session ?? null) : getSessionStorage();
  const now = options.now ?? (() => Date.now());
  const debounceMs = options.debounceMs ?? 500;

  let state: AppState = {
    projects: [],
    currentId: null,
    settings: { ...DEFAULT_SETTINGS },
    draft: null,
    saveState: "idle",
    loadNotice: null,
  };
  const listeners = new Set<(state: AppState) => void>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let initialized = false;

  const emit = () => {
    for (const listener of [...listeners]) listener(state);
  };

  const setState = (patch: Partial<AppState>) => {
    state = { ...state, ...patch };
    emit();
  };

  const persist = (): boolean => {
    const okProjects = writeJson(local, STORAGE_KEYS.projects, state.projects);
    let okCurrent = true;
    if (state.currentId) {
      okCurrent = writeRaw(local, STORAGE_KEYS.currentId, state.currentId);
    } else {
      removeKey(local, STORAGE_KEYS.currentId);
    }
    const ok = okProjects && okCurrent;
    setState({ saveState: ok ? "saved" : "error" });
    return ok;
  };

  const scheduleSave = () => {
    if (timer !== null) clearTimeout(timer);
    state = { ...state, saveState: "pending" };
    timer = setTimeout(() => {
      timer = null;
      persist();
    }, debounceMs);
    emit();
  };

  const saveNow = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    persist();
  };

  const init = () => {
    if (initialized) return;
    initialized = true;
    const notices: string[] = [];
    let projects: BrandProject[] = [];

    const rawProjects = readJson<unknown>(local, STORAGE_KEYS.projects);
    if (rawProjects.corrupt) {
      notices.push("저장된 브랜드 목록을 읽지 못했어요. 새 브랜드부터 다시 만들어 주세요.");
    } else if (rawProjects.existed) {
      if (!Array.isArray(rawProjects.value)) {
        notices.push("저장된 브랜드 목록 형식이 달라 읽지 못했어요.");
      } else {
        const result = normalizeProjects(rawProjects.value);
        projects = result.projects;
        if (result.dropped > 0) {
          notices.push("저장된 브랜드 중 일부를 읽지 못해 건너뛰었어요.");
        }
      }
    }

    let currentId = readRaw(local, STORAGE_KEYS.currentId);
    if (!currentId || !projects.some((project) => project.id === currentId)) {
      currentId = null;
    }

    const rawSettings = readJson<unknown>(local, STORAGE_KEYS.settings);
    const settings = normalizeSettings(rawSettings.value);
    const draft = readDraft(session);

    state = {
      projects,
      currentId,
      settings,
      draft,
      saveState: "idle",
      loadNotice: notices.length > 0 ? notices.join(" ") : null,
    };
    emit();
  };

  const subscribe = (listener: (state: AppState) => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const saveDraft = (draft: BrandDraft | null) => {
    writeDraft(session, draft);
    state = { ...state, draft };
    emit();
  };

  const updateSettings = (patch: Partial<Settings>) => {
    const settings = normalizeSettings({ ...state.settings, ...patch });
    const ok = writeJson(local, STORAGE_KEYS.settings, settings);
    state = {
      ...state,
      settings,
      saveState: ok || state.saveState === "pending" ? state.saveState : "error",
    };
    emit();
  };

  const updateProject = (id: string, patch: ProjectPatch): BrandProject | undefined => {
    let updated: BrandProject | undefined;
    const stamp = now();
    const projects = state.projects.map((project) => {
      if (project.id !== id) return project;
      updated = applyProjectPatch(project, patch, stamp);
      return updated;
    });
    if (!updated) return undefined;
    state = { ...state, projects };
    scheduleSave();
    return updated;
  };

  const restoreProject = (id: string, snapshot: BrandProject): BrandProject | undefined => {
    const current = state.projects.find((project) => project.id === id);
    if (!current) return undefined;
    const normalized = normalizeProject({
      ...snapshot,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: now(),
    });
    if (!normalized) return undefined;
    const projects = state.projects.map((project) => (project.id === id ? normalized : project));
    state = { ...state, projects };
    scheduleSave();
    return normalized;
  };

  const replaceAllProjects = (incoming: BrandProject[]): BrandProject[] => {
    const normalized = normalizeProjects(incoming.slice(0, MAX_PROJECTS));
    const projects = normalized.projects.map((project) => ({
      ...project,
      stage: "kit" as const,
    }));
    state = {
      ...state,
      projects,
      currentId: projects[0]?.id ?? null,
    };
    saveNow();
    return projects;
  };

  const createProjectFromDraft: Store["createProjectFromDraft"] = (
    draft,
    name,
    nameSource,
    createOptions = {},
  ) => {
    let projects = state.projects;
    if (projects.length >= MAX_PROJECTS) {
      const oldest = findOldestProject(projects);
      if (!createOptions.replaceOldest && oldest) {
        return { ok: false, reason: "limit", oldest };
      }
      if (oldest) projects = projects.filter((project) => project.id !== oldest.id);
    }
    const project = createProjectDomain(draft, name, nameSource, {
      now: now(),
      id: newId("b"),
    });
    const nextProjects = [project, ...projects].slice(0, MAX_PROJECTS);
    writeDraft(session, null);
    state = { ...state, projects: nextProjects, currentId: project.id, draft: null };
    scheduleSave();
    return { ok: true, project };
  };

  const addImportedProject: Store["addImportedProject"] = (source, importOptions = {}) => {
    const normalized = normalizeProject(source);
    if (!normalized) throw new Error("가져온 브랜드 정보가 올바르지 않아요.");
    let projects = state.projects;
    if (projects.length >= MAX_PROJECTS) {
      const oldest = findOldestProject(projects);
      if (!importOptions.replaceOldest && oldest) {
        return { ok: false, reason: "limit", oldest };
      }
      if (oldest) projects = projects.filter((project) => project.id !== oldest.id);
    }
    let incoming = normalized;
    if (projects.some((project) => project.id === incoming.id)) {
      incoming = { ...incoming, id: newId("b") };
    }
    const nextProjects = [incoming, ...projects].slice(0, MAX_PROJECTS);
    state = { ...state, projects: nextProjects, currentId: incoming.id };
    scheduleSave();
    return { ok: true, project: incoming };
  };

  const duplicateProject: Store["duplicateProject"] = (id, duplicateOptions = {}) => {
    const source = state.projects.find((project) => project.id === id);
    if (!source) return { ok: false, reason: "missing" };

    let projects = state.projects;
    let removedId: string | null = null;
    if (projects.length >= MAX_PROJECTS) {
      const oldest = findOldestProject(projects);
      if (!oldest) return { ok: false, reason: "missing" };
      if (!duplicateOptions.replaceOldest) {
        return { ok: false, reason: "limit", oldest };
      }
      removedId = oldest.id;
      projects = projects.filter((project) => project.id !== oldest.id);
    }

    const copy = cloneProject(source, { now: now(), id: newId("b") });
    const nextProjects = [copy, ...projects].slice(0, MAX_PROJECTS);
    const prevCurrentId = state.currentId;
    const nextCurrentId =
      prevCurrentId === null || prevCurrentId === removedId ? copy.id : prevCurrentId;
    state = { ...state, projects: nextProjects, currentId: nextCurrentId };
    scheduleSave();
    return { ok: true, project: copy };
  };

  const deleteProject = (id: string) => {
    const projects = state.projects.filter((project) => project.id !== id);
    if (projects.length === state.projects.length) return;
    state = {
      ...state,
      projects,
      currentId: state.currentId === id ? null : state.currentId,
    };
    saveNow();
  };

  const clearAllProjects = () => {
    writeDraft(session, null);
    state = { ...state, projects: [], currentId: null, draft: null };
    saveNow();
  };

  const setCurrentId = (id: string | null) => {
    if (id !== null && !state.projects.some((project) => project.id === id)) return;
    if (state.currentId === id) return;
    state = { ...state, currentId: id };
    scheduleSave();
  };

  const flush = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
      persist();
    } else if (state.saveState === "error" || state.saveState === "pending") {
      persist();
    }
  };

  const dismissLoadNotice = () => {
    if (state.loadNotice !== null) setState({ loadNotice: null });
  };

  return {
    getState: () => state,
    subscribe,
    init,
    saveDraft,
    updateSettings,
    updateProject,
    restoreProject,
    replaceAllProjects,
    createProjectFromDraft,
    addImportedProject,
    duplicateProject,
    deleteProject,
    clearAllProjects,
    setCurrentId,
    flush,
    dismissLoadNotice,
  };
}

let singleton: Store | null = null;

/** 앱 전체가 쓰는 하나의 스토어 (첫 호출 때 저장소에서 읽는다) */
export function getStore(): Store {
  if (!singleton) {
    singleton = createStore();
    singleton.init();
  }
  return singleton;
}
