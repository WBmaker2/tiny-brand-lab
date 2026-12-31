/** 되돌리기·다시 실행용 스냅샷 스택 (순수 함수, 최대 limit개) */

export type History<T> = {
  past: T[];
  future: T[];
  limit: number;
};

export const HISTORY_LIMIT = 25;

export function createHistory<T>(limit: number = HISTORY_LIMIT): History<T> {
  return { past: [], future: [], limit: Math.max(1, Math.floor(limit)) };
}

/** 현재 상태(previous)를 되돌리기 스택에 넣는다. 다시 실행 스택은 비운다. */
export function pushHistory<T>(history: History<T>, previous: T): History<T> {
  const past = [...history.past, previous];
  while (past.length > history.limit) past.shift();
  return { past, future: [], limit: history.limit };
}

export function canUndo<T>(history: History<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: History<T>): boolean {
  return history.future.length > 0;
}

export type HistoryStep<T> = { history: History<T>; snapshot: T };

/** current를 다시 실행 스택에 넣고 되돌리기 스택의 마지막 스냅샷을 돌려준다 */
export function undoHistory<T>(history: History<T>, current: T): HistoryStep<T> | null {
  if (history.past.length === 0) return null;
  const past = [...history.past];
  const snapshot = past.pop() as T;
  const future = [current, ...history.future];
  if (future.length > history.limit) future.length = history.limit;
  return { history: { past, future, limit: history.limit }, snapshot };
}

/** 현재를 되돌리기 스택에 넣고 다시 실행 스택의 첫 스냅샷을 돌려준다 */
export function redoHistory<T>(history: History<T>, current: T): HistoryStep<T> | null {
  if (history.future.length === 0) return null;
  const future = [...history.future];
  const snapshot = future.shift() as T;
  const past = [...history.past, current];
  while (past.length > history.limit) past.shift();
  return { history: { past, future, limit: history.limit }, snapshot };
}
