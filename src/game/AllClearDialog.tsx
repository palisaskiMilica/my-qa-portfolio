import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CONTACT_PREFILL_EVENT } from '../components/Experience';
import { Close } from '../components/Icons';
import { BlockMark, SLIT_COUNT } from './BlockMark';
import { useBugHunt } from './BugHuntContext';
import { OPEN_LOG_EVENT } from './HuntBar';
import { Beetle } from './RunningBug';
import './AllClearDialog.css';

const TEXT = {
  title: 'You got them all!',
  body: (n: number) =>
    `${n} out of ${n}. Kudos for those eagle eyes, and thank you for playing. Now let me do the same for your product.`,
  hints: (n: number) => (n === 0 ? 'No hints. Impressive!' : `Found with ${n} hint${n === 1 ? '' : 's'}.`),
  talk: 'Let’s talk',
  log: 'See what you found',
  close: 'Close',
};

const PINK = '#ffc4d6';
/** Lets the ladybug land and the last slit light up first. */
const OPEN_DELAY = 1200;
const SLIT_STEP = 80;

/** The mark with its slits lighting one after another (all at once with reduced motion). */
function LightingMark() {
  const [lit, setLit] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? SLIT_COUNT : 0,
  );
  useEffect(() => {
    if (lit >= SLIT_COUNT) return;
    const timer = window.setTimeout(() => setLit(lit + 1), SLIT_STEP);
    return () => window.clearTimeout(timer);
  }, [lit]);
  return <BlockMark lit={lit} ink={PINK} />;
}

/**
 * The celebration when the last bug is caught. It opens once per hunt, and only
 * in response to a catch: never on load, and never for "Ship the fixes".
 */
export function AllClearDialog() {
  const { lastCatch, complete, celebrated, markCelebrated, total, hintsUsed } = useBugHunt();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!lastCatch || !complete || celebrated) return;
    const timer = window.setTimeout(() => {
      markCelebrated();
      setOpen(true);
    }, OPEN_DELAY);
    return () => window.clearTimeout(timer);
    // Runs per catch; the other values belong to the same render as `lastCatch`.
  }, [lastCatch]);

  useLayoutEffect(() => {
    const el = dialog.current;
    // Browsers without <dialog> simply keep the "All clear." bar.
    if (!open || !el?.showModal || el.open) return;
    el.showModal();
    primary.current?.focus();
  }, [open]);

  // close() also hands focus back to the element that had it before.
  const close = () => dialog.current?.close();

  const talk = () => {
    close();
    // Where the form sits below the links (one column), go straight to it, or Name ends up off screen.
    const oneColumn = window.matchMedia('(max-width: 860px)').matches;
    document.querySelector(oneColumn ? '#contact .contact-form' : '#contact')?.scrollIntoView();
    // The contact form focuses its Name field on this event; there is no text to prefill.
    window.dispatchEvent(new CustomEvent(CONTACT_PREFILL_EVENT, { detail: '' }));
  };

  const openLog = () => {
    close();
    window.dispatchEvent(new Event(OPEN_LOG_EVENT));
  };

  return (
    <dialog
      ref={dialog}
      className="all-clear"
      aria-labelledby="all-clear-title"
      aria-describedby="all-clear-text all-clear-hints"
      onClose={() => setOpen(false)}
    >
      {open && (
        <>
          <div className="all-clear__body">
            <LightingMark />
            <h2 id="all-clear-title" className="all-clear__title">
              {TEXT.title}
            </h2>
            <p id="all-clear-text">{TEXT.body(total)}</p>
            <p id="all-clear-hints" className="all-clear__hints">
              {TEXT.hints(hintsUsed)}
            </p>
            <div className="all-clear__actions">
              <button ref={primary} type="button" className="all-clear__button is-primary" onClick={talk}>
                {TEXT.talk}
              </button>
              <button type="button" className="all-clear__button" onClick={openLog}>
                {TEXT.log}
              </button>
            </div>
            <button type="button" className="all-clear__close" aria-label={TEXT.close} onClick={close}>
              <Close size={26} />
            </button>
          </div>
          <div className="all-clear__beetle" aria-hidden="true">
            <Beetle />
          </div>
        </>
      )}
    </dialog>
  );
}
