/** Minimal undo/redo store. Pure, so it can be unit-tested. */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  lastKey?: string;
  lastAt: number;
}

export const HISTORY_LIMIT = 100;
export const COALESCE_MS = 700;

export const createHistory = <T,>(present: T): History<T> => ({ past: [], present, future: [], lastAt: 0 });

/** Records a new state. Edits sharing `key` within COALESCE_MS (e.g. dragging a slider) merge into one undo step. */
export function push<T>(h: History<T>, next: T, opts: { key?: string; now?: number } = {}): History<T> {
  if (Object.is(next, h.present)) return h;
  const now = opts.now ?? Date.now();
  if (opts.key && opts.key === h.lastKey && now - h.lastAt < COALESCE_MS && h.past.length > 0) {
    return { ...h, present: next, future: [], lastAt: now };
  }
  return {
    past: [...h.past, h.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    lastKey: opts.key,
    lastAt: now,
  };
}

/** Replaces the present without recording history (e.g. measuring text, loading a design). */
export const replace = <T,>(h: History<T>, next: T): History<T> => (Object.is(next, h.present) ? h : { ...h, present: next });

export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  const prev = h.past[h.past.length - 1];
  return { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future], lastAt: 0 };
}

export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  const [next, ...rest] = h.future;
  return { past: [...h.past, h.present], present: next, future: rest, lastAt: 0 };
}

export const canUndo = <T,>(h: History<T>) => h.past.length > 0;
export const canRedo = <T,>(h: History<T>) => h.future.length > 0;
