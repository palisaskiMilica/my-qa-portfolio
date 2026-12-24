import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BUGS, BUG_IDS, type BugId } from './bugs';
import { useMedia } from './Catch';

interface PersistedState {
  found: BugId[];
  hunting: boolean;
  falseAlarms: number;
  /** Visitor applied the fixes after finishing: planted bugs are switched off. */
  fixed: boolean;
  /** The celebration popup has been shown for this hunt. */
  celebrated: boolean;
}

const STORAGE_KEY = 'qa-portfolio.bug-hunt.v2';
const KEYBOARD_ONLY: BugId[] = BUGS.filter((bug) => bug.needsKeyboard).map((bug) => bug.id);
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** Keyboard-only bugs a touch-only visitor has not caught: they are not needed to finish. */
function skippedBugs(touchOnly: boolean, found: readonly BugId[]): BugId[] {
  return touchOnly ? KEYBOARD_ONLY.filter((id) => !found.includes(id)) : [];
}

/** Every bug that is needed to finish has been found. */
function isComplete(touchOnly: boolean, found: readonly BugId[]): boolean {
  const skipped = skippedBugs(touchOnly, found);
  return BUGS.every((bug) => found.includes(bug.id) || skipped.includes(bug.id));
}

/** 9 → "nine", for running text. */
export function inWords(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

const INITIAL: PersistedState = { found: [], hunting: false, falseAlarms: 0, fixed: false, celebrated: false };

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
      // Only honoured while the hunt is complete on this device (see `fixed` in the provider).
      fixed: d.fixed === true,
      celebrated: d.celebrated === true,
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
  /** How many bugs are needed to finish: all of them, minus `skipped`. */
  total: number;
  /** No mouse and no keyboard to expect: phones and tablets. */
  touchOnly: boolean;
  /** Keyboard-only bugs that are not required right now. */
  skipped: BugId[];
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
  celebrated: boolean;
  markCelebrated: () => void;
}

const BugHuntContext = createContext<BugHuntValue | null>(null);

export function BugHuntProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadState);
  const [message, setMessage] = useState<BugHuntValue['message']>(null);
  const [lastCatch, setLastCatch] = useState<BugHuntValue['lastCatch']>(null);
  const touchOnly = useMedia('(hover: none) and (pointer: coarse)');
  const skipped = useMemo(() => skippedBugs(touchOnly, state.found), [touchOnly, state.found]);
  const total = BUGS.length - skipped.length;
  const complete = isComplete(touchOnly, state.found);
  // If a keyboard turns up after a nine-bug finish, the hunt reopens and so do the bugs.
  const fixed = state.fixed && complete;

  useEffect(() => saveState(state), [state]);

  const say = useCallback((text: string) => setMessage((m) => ({ id: (m?.id ?? 0) + 1, text })), []);

  const isBugActive = useCallback((id: BugId) => BUG_IDS.has(id) && !fixed, [fixed]);
  const isFound = useCallback((id: BugId) => state.found.includes(id), [state.found]);

  const catchBug = useCallback(
    (id: BugId) => {
      if (!state.hunting || fixed || state.found.includes(id)) return;
      const found = [...state.found, id];
      setState({ ...state, found, fixed: false });
      setLastCatch((c) => ({ id, n: (c?.n ?? 0) + 1 }));
      say(isComplete(touchOnly, found) ? FINAL_MESSAGE : CATCH_MESSAGE);
    },
    [state, fixed, touchOnly, say],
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
    const count = inWords(BUGS.length - skippedBugs(touchOnly, []).length);
    say(`Fresh start. ${count[0].toUpperCase()}${count.slice(1)} bugs are back in place.`);
  }, [touchOnly, say]);

  const setFixed = useCallback(
    (next: boolean) => setState((prev) => ({ ...prev, fixed: next && isComplete(touchOnly, prev.found) })),
    [touchOnly],
  );

  const markCelebrated = useCallback(() => setState((prev) => ({ ...prev, celebrated: true })), []);

  const value = useMemo<BugHuntValue>(
    () => ({
      found: state.found,
      total,
      touchOnly,
      skipped,
      hunting: state.hunting,
      complete,
      fixed,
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
      celebrated: state.celebrated,
      markCelebrated,
    }),
    [state, total, touchOnly, skipped, complete, fixed, message, lastCatch, isBugActive, isFound, catchBug, falseAlarm, start, stop, reset, setFixed, markCelebrated],
  );

  return <BugHuntContext.Provider value={value}>{children}</BugHuntContext.Provider>;
}

export function useBugHunt(): BugHuntValue {
  const ctx = useContext(BugHuntContext);
  if (!ctx) throw new Error('useBugHunt must be used inside <BugHuntProvider>');
  return ctx;
}
