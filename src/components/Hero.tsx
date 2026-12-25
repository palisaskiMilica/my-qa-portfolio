import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { SITE } from '../data/content';
import { useBugHunt } from '../game/BugHuntContext';
import { Catchable, FoundTag, useMedia } from '../game/Catch';
import { ArrowRight, Play } from './Icons';
import './Hero.css';

const TOTAL_TESTS = 248;
const FLAKY_TEST = 'contact.spec.ts: shows confirmation after submit';

/** Illustrative test run. Run 1 starts with one flaky failure; it alternates on re-runs. */
function TestRunner({ broken, narrow }: { broken: boolean; narrow: boolean }) {
  const { isBugActive } = useBugHunt();
  const [run, setRun] = useState(1);
  const [failed, setFailed] = useState(1);
  const [passed, setPassed] = useState(TOTAL_TESTS - 1);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const rerun = () => {
    if (running) return;
    setRunning(true);
    timer.current = window.setTimeout(() => {
      const nextRun = run + 1;
      const nextFailed = nextRun % 2 === 0 ? 0 : 1;
      setFailed(nextFailed);
      // PLANTED BUG: run-counter — adds to the previous count instead of recalculating it.
      setPassed((prev) => (isBugActive('run-counter') ? prev + 1 : TOTAL_TESTS - nextFailed));
      setRun(nextRun);
      setRunning(false);
    }, 900);
  };

  const status = running ? 'Running' : failed ? 'Failed' : 'Passed';

  return (
    // PLANTED BUG: runner-clip — the panel keeps a fixed desktop width on narrow screens.
    <figure className={`run${broken ? ' run--fixed' : ''}`} aria-labelledby="run-title">
      <div className="run__top">
        <p id="run-title" className="run__title">
          <Catchable bug="runner-clip" showing={narrow && broken}>
            Test run {run}
          </Catchable>
        </p>
        <span className={`run__status is-${status.toLowerCase()}`}>{status}</span>
      </div>
      <dl className="run__stats" aria-live="polite">
        <div>
          <dt>Passed</dt>
          <dd>
            <Catchable bug="run-counter" showing={passed > TOTAL_TESTS}>
              {passed}
            </Catchable>{' '}
            <FoundTag id="run-counter" />
          </dd>
        </div>
        <div>
          <dt>Failed</dt>
          <dd>
            <Catchable>{failed}</Catchable>
          </dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>
            {/* This number is where the cut shows, so tapping it counts too. */}
            <Catchable bug="runner-clip" showing={narrow && broken}>
              {TOTAL_TESTS}
            </Catchable>
          </dd>
        </div>
      </dl>
      <p className="run__log">
        {/* Starts with the total, so run-counter can be spotted on phones, where runner-clip hides the Total column. */}
        {running
          ? `Running ${TOTAL_TESTS} tests...`
          : `${TOTAL_TESTS} tests run. ${failed ? `Failed: ${FLAKY_TEST}` : 'All green. Probably.'}`}
      </p>
      <div className="run__foot">
        <button type="button" className="btn btn--small" onClick={rerun} disabled={running}>
          <Play size={14} /> Run again
        </button>
        <figcaption>Sample suite, for the game</figcaption>
      </div>
    </figure>
  );
}

export function Hero() {
  const { start, hunting, isBugActive, catchBug } = useBugHunt();
  const narrow = useMedia('(max-width: 900px)');
  const broken = isBugActive('runner-clip');

  // PLANTED BUG: runner-clip — tapping the cut-off panel catches it; its own buttons keep working.
  const onSideClick = (e: MouseEvent<HTMLDivElement>) => {
    if (narrow && broken && !(e.target as Element).closest('button, .catch')) catchBug('runner-clip');
  };

  return (
    <div className="hero-band">
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__text">
        <p className="hero__label">{SITE.label}</p>
        <h1 id="hero-title" className="hero__title">
          <Catchable>{SITE.motto}</Catchable>
        </h1>
        <p className="hero__line">{SITE.line}</p>
        <p className="hero__statement">
          {SITE.headline[0]} {SITE.headline[1]}
        </p>
        <p className="hero__supporting">{SITE.supporting}</p>
        <div className="hero__ctas">
          <a className="btn btn--red" href="#contact">
            Contact me
          </a>
          <a className="btn" href="#experience">
            Explore my experience <ArrowRight />
          </a>
          {!hunting && (
            <button type="button" className="hero__hunt" onClick={start}>
              Start the bug hunt
            </button>
          )}
        </div>
      </div>
      {/* PLANTED BUG: runner-clip — the wrapper hides whatever sticks out. */}
      <div className={`hero__side${broken ? ' hero__side--clip' : ''}`} onClick={onSideClick}>
        <TestRunner broken={broken} narrow={narrow} />
        <p className="hero__hint">
          Something feels off. Can you find it? <FoundTag id="runner-clip" />
        </p>
      </div>
    </section>
    </div>
  );
}
