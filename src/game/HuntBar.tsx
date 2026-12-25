import { useEffect, useRef, useState } from 'react';
import { FINAL_MESSAGE, MAX_HINT, inWords, useBugHunt } from './BugHuntContext';
import { BlockMark } from './BlockMark';
import { HintCard, pointAt } from './HintCard';
import { BUGS } from './bugs';
import { useMedia } from './Catch';
import { ARRIVED_EVENT } from './RunningBug';
import './HuntBar.css';

/** Fired on window to open the bug log, e.g. from the celebration popup. */
export const OPEN_LOG_EVENT = 'bughunt:open-log';

const PINK = '#ffc4d6';
/** Lights the slit even if the ladybug never gets there. */
const ARRIVAL_FALLBACK = 1500;
const BLINK_TIME = 700;
/** This long without a catch, and the Hint button asks for attention. */
const NUDGE_AFTER = 60_000;

/**
 * The found count as the mark shows it: it follows the real count, but each
 * catch only lands when the ladybug arrives (or the fallback runs out).
 */
function useDisplayedFound(): { displayedFound: number; blink: boolean } {
  const { found, lastCatch } = useBugHunt();
  const [displayed, setDisplayed] = useState(found.length);
  const [blink, setBlink] = useState(false);
  const fallbacks = useRef<number[]>([]);
  const blinkTimer = useRef<number | undefined>(undefined);
  const shown = useRef(found.length);

  const clearTimers = () => {
    fallbacks.current.forEach((t) => window.clearTimeout(t));
    fallbacks.current = [];
    window.clearTimeout(blinkTimer.current);
  };

  const land = (count: number) => {
    if (count <= shown.current) return;
    shown.current = count;
    setDisplayed(count);
    setBlink(true);
    window.clearTimeout(blinkTimer.current);
    blinkTimer.current = window.setTimeout(() => setBlink(false), BLINK_TIME);
  };

  useEffect(() => {
    const onArrived = (e: Event) => land((e as CustomEvent<number>).detail);
    window.addEventListener(ARRIVED_EVENT, onArrived);
    return () => {
      window.removeEventListener(ARRIVED_EVENT, onArrived);
      clearTimers();
    };
    // `land` and `clearTimers` only use refs and state setters.
  }, []);

  useEffect(() => {
    if (lastCatch) {
      const count = found.length;
      fallbacks.current.push(window.setTimeout(() => land(count), ARRIVAL_FALLBACK));
      return;
    }
    // Reset: drop anything still on its way.
    clearTimers();
    shown.current = found.length;
    setDisplayed(found.length);
    setBlink(false);
    // Runs per catch; `found` belongs to the same render as `lastCatch`.
  }, [lastCatch]);

  return { displayedFound: Math.min(displayed, found.length), blink };
}

/**
 * A label that changes without resizing its button: every version takes up room, one is visible.
 * iPhone Safari keeps a button in the log at its old width, which cut off a longer label.
 */
function SteadyLabel({ options, shown }: { options: string[]; shown: string }) {
  return (
    <span className="steady-label">
      {options.map((text) => (
        <span key={text} className={text === shown ? undefined : 'is-spare'}>
          {text}
        </span>
      ))}
    </span>
  );
}

function ResetButton({ steady = false }: { steady?: boolean }) {
  const { reset } = useBugHunt();
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const click = () => {
    if (armed) {
      window.clearTimeout(timer.current);
      setArmed(false);
      reset();
      return;
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), 3500);
  };
  return (
    <button type="button" className={`hunt-link ${armed ? 'is-armed' : ''}`} onClick={click}>
      {steady ? (
        <SteadyLabel options={['Reset', 'Tap again']} shown={armed ? 'Tap again' : 'Reset'} />
      ) : armed ? (
        <>
          <span className="hunt-wide">Click again to reset</span>
          <span className="hunt-narrow">Tap again</span>
        </>
      ) : (
        'Reset'
      )}
    </button>
  );
}

const TEXT_FIELD =
  'input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range]), textarea, select, [contenteditable]:not([contenteditable=false])';

/** True while a text field has focus, or the on-screen keyboard is open, on a touch-only device. */
function useTyping(): boolean {
  const touchOnly = useMedia('(hover: none) and (pointer: coarse)');
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!touchOnly) return;
    const viewport = window.visualViewport;
    let timer: number | undefined;
    const check = () => {
      const inField = document.activeElement?.matches(TEXT_FIELD) ?? false;
      // Times the scale, because zooming in shrinks the visible height as well.
      const keyboardOpen = viewport ? viewport.height * viewport.scale < window.innerHeight * 0.75 : false;
      setTyping(inField || keyboardOpen);
    };
    // Waits for the next field to get focus, so the bar doesn't flash in between.
    const checkSoon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(check, 0);
    };
    check();
    document.addEventListener('focusin', check);
    document.addEventListener('focusout', checkSoon);
    viewport?.addEventListener('resize', check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', check);
      document.removeEventListener('focusout', checkSoon);
      viewport?.removeEventListener('resize', check);
      setTyping(false);
    };
  }, [touchOnly]);

  return typing;
}

/** True once per catch, after a minute without the next one. Waits while `paused`. */
function useNudge(paused: boolean): [boolean, () => void] {
  const { hunting, complete, lastCatch, nudge } = useBugHunt();
  const [nudged, setNudged] = useState(false);
  const spent = useRef(false);

  // Declared first, so a new catch frees the nudge before the timer below looks at it.
  useEffect(() => {
    spent.current = false;
    setNudged(false);
  }, [lastCatch]);

  useEffect(() => {
    if (!hunting || complete || paused || spent.current) return;
    const timer = window.setTimeout(() => {
      spent.current = true;
      setNudged(true);
      nudge();
    }, NUDGE_AFTER);
    return () => window.clearTimeout(timer);
  }, [hunting, complete, paused, lastCatch, nudge]);

  return [nudged, () => setNudged(false)];
}

/** The bug-hunt panel: a bar fixed to the bottom of the page, with an expandable log. */
export function HuntBar() {
  const { found, total, skipped, hunting, complete, fixed, falseAlarms, message, start, stop, setFixed, hintBug, hintLevel, hintsUsed, nextHint } = useBugHunt();
  const { displayedFound, blink } = useDisplayedFound();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const hintButton = useRef<HTMLButtonElement>(null);
  const hintShown = hintOpen && hunting && !complete && hintBug !== null;
  const typing = useTyping();
  const mobile = useMedia('(max-width: 600px), (hover: none) and (pointer: coarse)');
  const [nudged, clearNudge] = useNudge(hintShown || typing);
  // Never in the "All clear." state.
  const hidden = typing && !complete ? 'is-hidden-for-keyboard' : '';

  useEffect(() => {
    if (!typing) return;
    setOpen(false);
    setHintOpen(false);
  }, [typing]);

  // Catching the hinted bug (or pausing) closes the card for good, not just until the next hint.
  useEffect(() => {
    if (!hintShown) setHintOpen(false);
  }, [hintShown]);

  // The last hint also shows the place, again each time the card is reopened.
  useEffect(() => {
    const bug = BUGS.find((b) => b.id === hintBug);
    if (hintShown && hintLevel === MAX_HINT && bug) pointAt(bug.hintTarget);
  }, [hintShown, hintBug, hintLevel]);

  const pressHint = () => {
    clearNudge();
    setOpen(false);
    setHintOpen(true);
    // Reopening the card shows the current hint again; only a new one counts.
    if (hintShown || hintLevel === 0) nextHint();
  };

  const closeHint = () => {
    setHintOpen(false);
    hintButton.current?.focus();
  };

  useEffect(() => {
    const onOpenLog = () => {
      setHintOpen(false);
      setOpen(true);
      toggle.current?.focus();
    };
    window.addEventListener(OPEN_LOG_EVENT, onOpenLog);
    return () => window.removeEventListener(OPEN_LOG_EVENT, onOpenLog);
  }, []);

  const discovered = BUGS.filter((bug) => found.includes(bug.id));
  const done = complete && displayedFound === total;
  const progress = Math.round((found.length / total) * 100);

  const shipButton = (
    <button type="button" className="hunt-button" onClick={() => setFixed(!fixed)} aria-pressed={fixed}>
      <SteadyLabel
        options={['Ship the fixes', 'Restore the bugs']}
        shown={fixed ? 'Restore the bugs' : 'Ship the fixes'}
      />
    </button>
  );

  const log = (
    <div id="hunt-log" className="hunt-log" hidden={!open}>
      <div className="hunt-log__inner">
        <p className="hunt-log__intro">
          This page has {inWords(total)} bugs on purpose: functional, visual, data and accessibility ones. Click anything
          that looks wrong. Some only show when you test them: submit forms, try limits, resize, use the keyboard.
        </p>
        <dl className="hunt-log__stats">
          <div>
            <dt>Found</dt>
            <dd>{found.length}</dd>
          </div>
          <div>
            <dt>Left</dt>
            <dd>{total - found.length}</dd>
          </div>
          <div>
            <dt>Progress</dt>
            <dd>{progress}%</dd>
          </div>
          <div>
            <dt>False alarms</dt>
            <dd>{falseAlarms}</dd>
          </div>
          <div>
            <dt>Hints used</dt>
            <dd>{hintsUsed}</dd>
          </div>
        </dl>
        {skipped.length > 0 && (
          <p className="hunt-log__keyboard">
            {skipped.length} more {skipped.length === 1 ? 'bug needs' : 'bugs need'} a keyboard. Try it on a computer.
          </p>
        )}
        {discovered.length === 0 ? (
          <p className="hunt-log__muted">Nothing found yet.</p>
        ) : (
          <ol className="hunt-log__list">
            {discovered.map((bug) => (
              <li key={bug.id}>
                <p className="hunt-log__title">{bug.title}</p>
                <p className="hunt-log__concept">{bug.concept}</p>
                <p className="hunt-log__text">
                  {bug.explanation} {bug.catchRule}
                </p>
              </li>
            ))}
          </ol>
        )}
        <div className="hunt-log__actions">
          {/* On phones the bar has no room for it, so it lives here. */}
          {done && <span className="hunt-narrow">{shipButton}</span>}
          {hunting && !complete && (
            <button type="button" className="hunt-link" onClick={stop}>
              Pause the hunt
            </button>
          )}
          <ResetButton steady={mobile} />
        </div>
      </div>
    </div>
  );

  const logToggle = (
    <button
      ref={toggle}
      type="button"
      className="hunt-toggle"
      aria-expanded={open}
      aria-controls="hunt-log"
      onClick={() => {
        setHintOpen(false);
        setOpen((o) => !o);
      }}
    >
      <span className="hunt-wide">{open ? 'Close log' : 'Bug log'}</span>
      <span className="hunt-narrow">{open ? 'Close' : 'Log'}</span>
    </button>
  );

  if (done) {
    return (
      <aside className="hunt-bar is-done" aria-label="Bug hunt">
        {log}
        <div className="hunt-bar__row">
          <div className="hunt-bar__done">
            <h2>All clear.</h2>
            <p role="status" className="hunt-sr-narrow">
              {FINAL_MESSAGE}
            </p>
          </div>
          <div className="hunt-bar__actions">
            {logToggle}
            <span className="hunt-wide">{shipButton}</span>
            <ResetButton />
          </div>
        </div>
      </aside>
    );
  }

  if (!hunting) {
    const mark = <BlockMark lit={displayedFound} blink={blink} ink={PINK} />;
    return (
      <aside className={`hunt-bar is-idle ${found.length > 0 ? 'is-paused' : ''} ${hidden}`} aria-label="Bug hunt">
        {log}
        <div className="hunt-bar__row">
          <p className="hunt-sr-narrow">
            {found.length > 0
              ? `Hunt paused. ${found.length} of ${total} found.`
              : `This page has ${inWords(total)} bugs on purpose.`}
          </p>
          <div className="hunt-bar__actions">
            {/* On phones and tablets the mark starts the hunt too. */}
            {mobile ? (
              <button
                type="button"
                className="hunt-mark"
                aria-label={found.length > 0 ? 'Resume the bug hunt' : 'Start the bug hunt'}
                onClick={start}
              >
                {mark}
              </button>
            ) : (
              mark
            )}
            {found.length > 0 && logToggle}
            <button type="button" className="hunt-start" onClick={start}>
              {found.length > 0 ? (
                'Resume'
              ) : (
                <>
                  Start<span className="hunt-wide"> the hunt</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className={`hunt-bar is-hunting ${hidden}`} aria-label="Bug hunt">
      {log}
      <div className="hunt-bar__row">
        <div className="hunt-bar__status">
          <BlockMark
            active
            lit={displayedFound}
            blink={blink}
            ink={PINK}
            label={`bug hunt, ${displayedFound} of ${total} slits lit`}
          />
          <div>
            <p className="hunt-bar__count">
              <span className="hunt-sr-narrow">
                {displayedFound} of {total} found
              </span>
              <span className="hunt-narrow" aria-hidden="true">
                {displayedFound}/{total}
              </span>
            </p>
            <p role="status" aria-live="polite" key={message?.id} className="hunt-bar__msg hunt-sr-narrow">
              {message?.text ?? 'Click anything that looks wrong.'}
            </p>
          </div>
        </div>
        <div className="hunt-bar__actions">
          {!complete && (
            <button
              ref={hintButton}
              type="button"
              className={`hunt-toggle hunt-hint ${nudged ? 'is-nudged' : ''}`}
              aria-expanded={hintShown}
              onClick={pressHint}
            >
              Hint
            </button>
          )}
          {logToggle}
        </div>
        {hintShown && <HintCard onClose={closeHint} />}
      </div>
    </aside>
  );
}
