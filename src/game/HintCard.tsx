import { useEffect, useRef } from 'react';
import { Close } from '../components/Icons';
import { MAX_HINT, NEW_HINT_BUG_MESSAGE, useBugHunt } from './BugHuntContext';
import { BUGS } from './bugs';
import './HintCard.css';

const TARGET_CLASS = 'hint-target';
const TARGET_TIME = 2500;

let clearTarget: (() => void) | undefined;

/** Scrolls an area into view and outlines it for a moment. */
export function pointAt(selector: string): void {
  clearTarget?.();
  const el = document.querySelector(selector);
  if (!el) return;
  // The menu is always on screen; scrolling to it would only move the page about.
  if (!el.closest('.header')) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }
  el.classList.add(TARGET_CLASS);
  const timer = window.setTimeout(() => clearTarget?.(), TARGET_TIME);
  clearTarget = () => {
    window.clearTimeout(timer);
    el.classList.remove(TARGET_CLASS);
    clearTarget = undefined;
  };
}

/** The hint card above the bar. Not modal: the page stays usable while it is open. */
export function HintCard({ onClose }: { onClose: () => void }) {
  const { hintBug, hintLevel, hasOtherBug, nextHint, otherBug } = useBugHunt();
  const card = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    card.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const bug = BUGS.find((b) => b.id === hintBug);
  if (!bug) return null;
  const last = hintLevel === MAX_HINT;

  // aria-disabled instead of disabled: the button keeps focus when it runs out.
  return (
    <div ref={card} className="hint-card" role="dialog" aria-labelledby="hint-card-title" tabIndex={-1}>
      <p id="hint-card-title" className="hint-card__step">
        {hintLevel === 0 ? 'New bug' : `Hint ${hintLevel} of ${MAX_HINT}`}
      </p>
      <p className="hint-card__text">{hintLevel === 0 ? NEW_HINT_BUG_MESSAGE : bug.hints[hintLevel - 1]}</p>
      <div className="hint-card__actions">
        <button type="button" className="hint-card__button" aria-disabled={last} onClick={nextHint}>
          {last ? 'That’s all, go get it!' : hintLevel === 0 ? 'First hint' : 'Another hint'}
        </button>
        <button type="button" className="hint-card__button" aria-disabled={!hasOtherBug} onClick={otherBug}>
          Different bug
        </button>
      </div>
      <button type="button" className="hint-card__close" aria-label="Close hint" onClick={onClose}>
        <Close size={22} />
      </button>
    </div>
  );
}
