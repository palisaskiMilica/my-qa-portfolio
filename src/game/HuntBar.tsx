import { useEffect, useRef, useState } from 'react';
import { FINAL_MESSAGE, useBugHunt } from './BugHuntContext';
import { BlockMark } from './BlockMark';
import { BUGS } from './bugs';
import { ARRIVED_EVENT } from './RunningBug';
import './HuntBar.css';

const NIGHT = '#171410';
/** Lights the slit even if the beetle never gets there. */
const ARRIVAL_FALLBACK = 1500;
const BLINK_TIME = 700;

/**
 * The found count as the mark shows it: it follows the real count, but each
 * catch only lands when the beetle arrives (or the fallback runs out).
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

function ResetButton() {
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
      {armed ? 'Click again to reset' : 'Reset'}
    </button>
  );
}

/** The bug-hunt panel: a bar fixed to the bottom of the page, with an expandable log. */
export function HuntBar() {
  const { found, total, hunting, complete, fixed, falseAlarms, message, start, stop, setFixed } = useBugHunt();
  const { displayedFound, blink } = useDisplayedFound();
  const [open, setOpen] = useState(false);
  const discovered = BUGS.filter((bug) => found.includes(bug.id));
  const progress = Math.round((found.length / total) * 100);

  const log = (
    <div id="hunt-log" className="hunt-log" hidden={!open}>
      <div className="hunt-log__inner">
        <p className="hunt-log__intro">
          Ten bugs are planted on this page: functional, visual, data and accessibility ones. Click anything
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
        </dl>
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
          <ResetButton />
          {hunting && !complete && (
            <button type="button" className="hunt-link" onClick={stop}>
              Pause the hunt
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const logToggle = (
    <button
      type="button"
      className="hunt-toggle"
      aria-expanded={open}
      aria-controls="hunt-log"
      onClick={() => setOpen((o) => !o)}
    >
      {open ? 'Close log' : 'Bug log'}
    </button>
  );

  if (complete && displayedFound === total) {
    return (
      <aside className="hunt-bar is-done" aria-label="Bug hunt">
        {log}
        <div className="hunt-bar__row">
          <div className="hunt-bar__done">
            <h2>All clear.</h2>
            <p role="status">{FINAL_MESSAGE}</p>
          </div>
          <div className="hunt-bar__actions">
            {logToggle}
            <button type="button" className="hunt-button" onClick={() => setFixed(!fixed)} aria-pressed={fixed}>
              {fixed ? 'Restore the bugs' : 'Ship the fixes'}
            </button>
            <ResetButton />
          </div>
        </div>
      </aside>
    );
  }

  if (!hunting) {
    return (
      <aside className="hunt-bar" aria-label="Bug hunt">
        {log}
        <div className="hunt-bar__row">
          <p>
            {found.length > 0
              ? `Hunt paused. ${found.length} of ${total} found.`
              : 'This page has ten bugs on purpose.'}
          </p>
          <div className="hunt-bar__actions">
            {found.length > 0 && logToggle}
            <button type="button" className="hunt-start" onClick={start}>
              <BlockMark lit={displayedFound} blink={blink} ink={NIGHT} />
              <span>{found.length > 0 ? 'Resume' : 'Start the hunt'}</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="hunt-bar is-hunting" aria-label="Bug hunt">
      {log}
      <div className="hunt-bar__row">
        <div className="hunt-bar__status">
          <BlockMark
            lit={displayedFound}
            blink={blink}
            ink={NIGHT}
            label={`bug hunt, ${displayedFound} of ${total} slits lit`}
          />
          <div>
            <p className="hunt-bar__count">
              {displayedFound} of {total} found
            </p>
            <p role="status" aria-live="polite" key={message?.id} className="hunt-bar__msg">
              {message?.text ?? 'Click anything that looks wrong.'}
            </p>
          </div>
        </div>
        <div className="hunt-bar__actions">{logToggle}</div>
      </div>
    </aside>
  );
}
