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
  /** The bug the hints are about, and how many of its three hints are showing. */
  hintBug: BugId | null;
  hintLevel: number;
  /** Every hint revealed in this hunt. */
  hintsUsed: number;
}

export const MAX_HINT = 3;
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

const INITIAL: PersistedState = {
  found: [],
  hunting: false,
  falseAlarms: 0,
  fixed: false,
  celebrated: false,
  hintBug: null,
  hintLevel: 0,
  hintsUsed: 0,
};

function isBugId(value: unknown): value is BugId {
  return typeof value === 'string' && BUG_IDS.has(value);
}

/** A whole number from 0 up; anything else counts as 0. */
function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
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
    const hintBug = isBugId(d.hintBug) && !found.includes(d.hintBug) ? d.hintBug : null;
    return {
      found,
      falseAlarms: toCount(d.falseAlarms),
      hintBug,
      hintLevel: hintBug ? Math.min(MAX_HINT, toCount(d.hintLevel)) : 0,
      hintsUsed: toCount(d.hintsUsed),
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
export const NUDGE_MESSAGE = 'Stuck? Try a hint.';
export const NEW_HINT_BUG_MESSAGE = 'A different bug it is. Ready for the first hint?';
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
  hintBug: BugId | null;
  hintLevel: number;
  hintsUsed: number;
  /** There is another unfound bug to switch the hints to. */
  hasOtherBug: boolean;
  /** Reveals the next hint, picking a bug first if there is none. */
  nextHint: () => void;
  /** Moves the hints to the next unfound bug, with none of its hints revealed yet. */
  otherBug: () => void;
  /** Suggests a hint in the status line. */
  nudge: () => void;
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
      const solved = id === state.hintBug;
      setState({
        ...state,
        found,
        fixed: false,
        hintBug: solved ? null : state.hintBug,
        hintLevel: solved ? 0 : state.hintLevel,
      });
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

  /** Bugs still to find, in registry order: the only ones worth a hint. */
  const pending = useMemo(
    () => BUGS.filter((bug) => !state.found.includes(bug.id) && !skipped.includes(bug.id)),
    [state.found, skipped],
  );
  const hintIndex = pending.findIndex((bug) => bug.id === state.hintBug);
  const hintBug = hintIndex >= 0 ? pending[hintIndex].id : null;
  const hintLevel = hintBug ? state.hintLevel : 0;
  const hasOtherBug = pending.length > 1;

  const nextHint = useCallback(() => {
    const bug = pending[Math.max(0, hintIndex)];
    if (!state.hunting || !bug || hintLevel >= MAX_HINT) return;
    setState({ ...state, hintBug: bug.id, hintLevel: hintLevel + 1, hintsUsed: state.hintsUsed + 1 });
    say(bug.hints[hintLevel]);
  }, [state, pending, hintIndex, hintLevel, say]);

  const otherBug = useCallback(() => {
    if (!state.hunting || !hasOtherBug) return;
    setState({ ...state, hintBug: pending[(hintIndex + 1) % pending.length].id, hintLevel: 0 });
    say(NEW_HINT_BUG_MESSAGE);
  }, [state, pending, hintIndex, hasOtherBug, say]);

  const nudge = useCallback(() => say(NUDGE_MESSAGE), [say]);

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
      hintBug,
      hintLevel,
      hintsUsed: state.hintsUsed,
      hasOtherBug,
      nextHint,
      otherBug,
      nudge,
    }),
    [state, total, touchOnly, skipped, complete, fixed, message, lastCatch, isBugActive, isFound, catchBug, falseAlarm, start, stop, reset, setFixed, markCelebrated, hintBug, hintLevel, hasOtherBug, nextHint, otherBug, nudge],
  );

  return <BugHuntContext.Provider value={value}>{children}</BugHuntContext.Provider>;
}

export function useBugHunt(): BugHuntValue {
  const ctx = useContext(BugHuntContext);
  if (!ctx) throw new Error('useBugHunt must be used inside <BugHuntProvider>');
  return ctx;
}
