import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BUGS, BUG_IDS, type BugId } from './bugs';

interface PersistedState {
  found: BugId[];
  hunting: boolean;
  falseAlarms: number;
  /** Visitor applied the fixes after finishing: planted bugs are switched off. */
  fixed: boolean;
}

const STORAGE_KEY = 'qa-portfolio.bug-hunt.v2';
const INITIAL: PersistedState = { found: [], hunting: false, falseAlarms: 0, fixed: false };

function isBugId(value: unknown): value is BugId {
  return typeof value === 'string' && BUG_IDS.has(value);
}

/** Reads saved progress defensively: bad or foreign data falls back to a fresh game. */
function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return INITIAL;
    const d = data as Record<string, unknown>;
    const found = Array.isArray(d.found) ? [...new Set(d.found.filter(isBugId))] : [];
    const falseAlarms =
      typeof d.falseAlarms === 'number' && Number.isInteger(d.falseAlarms) && d.falseAlarms >= 0 ? d.falseAlarms : 0;
    return {
      found,
      falseAlarms,
      hunting: d.hunting === true,
      fixed: found.length === BUGS.length && d.fixed === true,
    };
  } catch {
    return INITIAL;
  }
}

function saveState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode, sandboxed frames). Progress then lasts for this visit.
  }
}

export const CATCH_MESSAGE = 'Nice catch. That wasn’t supposed to happen.';
export const MISS_MESSAGE = 'Works as intended. Keep looking.';
export const FINAL_MESSAGE = 'Quality is not about perfection. It’s about knowing where to look.';

interface BugHuntValue {
  found: readonly BugId[];
  total: number;
  hunting: boolean;
  complete: boolean;
  fixed: boolean;
  falseAlarms: number;
  /** Latest message for the status line, with a counter so repeats are announced. */
  message: { id: number; text: string } | null;
  /** The most recent catch; `n` goes up by one each time. Null until a catch, and after a reset. */
  lastCatch: { id: BugId; n: number } | null;
  isBugActive: (id: BugId) => boolean;
  isFound: (id: BugId) => boolean;
  /** Records a catch. Ignored unless the hunt is on and the bug is active. */
  catchBug: (id: BugId) => void;
  falseAlarm: () => void;
  start: () => void;
  stop: () => void;
  reset: () => void;
  setFixed: (fixed: boolean) => void;
}

const BugHuntContext = createContext<BugHuntValue | null>(null);

export function BugHuntProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadState);
  const [message, setMessage] = useState<BugHuntValue['message']>(null);
  const [lastCatch, setLastCatch] = useState<BugHuntValue['lastCatch']>(null);
  const total = BUGS.length;

  useEffect(() => saveState(state), [state]);

  const say = useCallback((text: string) => setMessage((m) => ({ id: (m?.id ?? 0) + 1, text })), []);

  const isBugActive = useCallback((id: BugId) => BUG_IDS.has(id) && !state.fixed, [state.fixed]);
  const isFound = useCallback((id: BugId) => state.found.includes(id), [state.found]);

  const catchBug = useCallback(
    (id: BugId) => {
      if (!state.hunting || state.fixed || state.found.includes(id)) return;
      const found = [...state.found, id];
      setState({ ...state, found });
      setLastCatch((c) => ({ id, n: (c?.n ?? 0) + 1 }));
      say(found.length === total ? FINAL_MESSAGE : CATCH_MESSAGE);
    },
    [state, total, say],
  );

  const falseAlarm = useCallback(() => {
    if (!state.hunting) return;
    setState({ ...state, falseAlarms: state.falseAlarms + 1 });
    say(MISS_MESSAGE);
  }, [state, say]);

  const start = useCallback(() => {
    setState((prev) => ({ ...prev, hunting: true }));
    say('Click anything that looks wrong. Some bugs only show when you test them.');
  }, [say]);

  const stop = useCallback(() => setState((prev) => ({ ...prev, hunting: false })), []);

  const reset = useCallback(() => {
    setState({ ...INITIAL, hunting: true });
    setLastCatch(null);
    say('Fresh start. Ten bugs are back in place.');
  }, [say]);

  const setFixed = useCallback(
    (fixed: boolean) => setState((prev) => ({ ...prev, fixed: fixed && prev.found.length === total })),
    [total],
  );

  const value = useMemo<BugHuntValue>(
    () => ({
      found: state.found,
      total,
      hunting: state.hunting,
      complete: state.found.length === total,
      fixed: state.fixed,
      falseAlarms: state.falseAlarms,
      message,
      lastCatch,
      isBugActive,
      isFound,
      catchBug,
      falseAlarm,
      start,
      stop,
      reset,
      setFixed,
    }),
    [state, total, message, lastCatch, isBugActive, isFound, catchBug, falseAlarm, start, stop, reset, setFixed],
  );

  return <BugHuntContext.Provider value={value}>{children}</BugHuntContext.Provider>;
}

export function useBugHunt(): BugHuntValue {
  const ctx = useContext(BugHuntContext);
  if (!ctx) throw new Error('useBugHunt must be used inside <BugHuntProvider>');
  return ctx;
}
