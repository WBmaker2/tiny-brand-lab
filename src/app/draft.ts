import { normalizeDraft } from "../domain/brand";
import type { BrandDraft } from "../domain/types";
import { readJson, STORAGE_KEYS, writeJson, removeKey, type StorageLike } from "../storage/local";

/** 설정·이름 후보 단계의 초안(D7). localStorage가 아니라 sessionStorage에만 둔다 */

export function readDraft(storage: StorageLike | null | undefined): BrandDraft | null {
  const result = readJson<unknown>(storage, STORAGE_KEYS.draft);
  if (!result.existed || result.corrupt) return null;
  const draft = normalizeDraft(result.value);
  return draft;
}

export function writeDraft(storage: StorageLike | null | undefined, draft: BrandDraft | null): boolean {
  if (draft === null) {
    removeKey(storage, STORAGE_KEYS.draft);
    return true;
  }
  return writeJson(storage, STORAGE_KEYS.draft, draft);
}
