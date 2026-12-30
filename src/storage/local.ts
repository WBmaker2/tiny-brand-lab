/** localStorage·sessionStorage 접근을 안전하게 감싼다 (사생활 모드·용량 초과 대비) */

export const STORAGE_KEYS = {
  projects: "tiny-brand-lab:v1:projects",
  currentId: "tiny-brand-lab:v1:currentId",
  settings: "tiny-brand-lab:v1:settings",
  draft: "tiny-brand-lab:v1:draft",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function getLocalStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getSessionStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readRaw(storage: StorageLike | null | undefined, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/** 저장 성공 시 true. 용량 초과·차단이면 false */
export function writeRaw(storage: StorageLike | null | undefined, key: string, value: string): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeKey(storage: StorageLike | null | undefined, key: string): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // 무시: 이미 없거나 접근할 수 없는 저장소
  }
}

export type ReadJsonResult<T> = {
  value: T | null;
  /** 값이 있었는데 JSON으로 읽지 못했을 때 true */
  corrupt: boolean;
  /** 저장소 자체에 값이 없을 때 false */
  existed: boolean;
};

export function readJson<T>(storage: StorageLike | null | undefined, key: string): ReadJsonResult<T> {
  const raw = readRaw(storage, key);
  if (raw === null || raw === "") return { value: null, corrupt: false, existed: false };
  try {
    return { value: JSON.parse(raw) as T, corrupt: false, existed: true };
  } catch {
    return { value: null, corrupt: true, existed: true };
  }
}

export function writeJson(storage: StorageLike | null | undefined, key: string, value: unknown): boolean {
  let text: string;
  try {
    text = JSON.stringify(value);
  } catch {
    return false;
  }
  return writeRaw(storage, key, text);
}
