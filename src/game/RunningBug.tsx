import { useEffect, useRef } from 'react';
import { slitCenter } from './BlockMark';
import { useBugHunt } from './BugHuntContext';
import './RunningBug.css';

/** A flat, top-down ladybug drawn facing up: big eyes, long antennae, spotted red back. */
export function Ladybug() {
  return (
    <svg className="beetle" viewBox="0 0 40 50" aria-hidden="true" focusable="false">
      <g className="beetle__antennae" fill="none" stroke="#171410" strokeWidth="1.6" strokeLinecap="round">
        <path d="M16.5 10C14 6 11 3.5 8 2" />
        <path d="M23.5 10C26 6 29 3.5 32 2" />
        <circle cx="8" cy="2" r="1.4" fill="#171410" />
        <circle cx="32" cy="2" r="1.4" fill="#171410" />
      </g>
      <g className="beetle__legs beetle__legs--a" fill="none" stroke="#171410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 21 5 18 3 14" />
        <path d="M29 29 36 30 38 34" />
        <path d="M12 37 6 42 5 47" />
      </g>
      <g className="beetle__legs beetle__legs--b" fill="none" stroke="#171410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M29 21 35 18 37 14" />
        <path d="M11 29 4 30 2 34" />
        <path d="M28 37 34 42 35 47" />
      </g>
      <ellipse cx="20" cy="30" rx="13.5" ry="14.5" fill="#d81e2c" stroke="#171410" strokeWidth="1.8" />
      <path d="M20 16.5V44" stroke="#171410" strokeWidth="1.6" />
      <circle cx="13.5" cy="25" r="2.7" fill="#171410" />
      <circle cx="26.5" cy="25" r="2.7" fill="#171410" />
      <circle cx="12.5" cy="34.5" r="2.4" fill="#171410" />
      <circle cx="27.5" cy="34.5" r="2.4" fill="#171410" />
      <circle cx="16.2" cy="40.5" r="1.8" fill="#171410" />
      <circle cx="23.8" cy="40.5" r="1.8" fill="#171410" />
      <ellipse cx="13.8" cy="20.5" rx="2.6" ry="1.4" fill="#fff" opacity="0.55" transform="rotate(-30 13.8 20.5)" />
      <ellipse cx="20" cy="14.5" rx="7.5" ry="5.2" fill="#171410" />
      <circle cx="16.6" cy="12" r="3.3" fill="#fff" stroke="#171410" strokeWidth="1.3" />
      <circle cx="23.4" cy="12" r="3.3" fill="#fff" stroke="#171410" strokeWidth="1.3" />
      <circle className="beetle__pupil" cx="17" cy="11.5" r="1.5" fill="#171410" />
      <circle className="beetle__pupil" cx="23" cy="11.5" r="1.5" fill="#171410" />
    </svg>
  );
}

/** Kept so existing imports (e.g. the All clear dialog) still work. */
export const Beetle = Ladybug;

/** Fired on window when the ladybug has carried a catch into the mark. `detail` is the found count. */
export const ARRIVED_EVENT = 'bughunt:arrived';

const SPEED = 360; // px per second
const START_DELAY = 1200;
const CARRY_TIME = 1000;

type Point = { x: number; y: number };

interface Run {
  at: (t: number) => Point;
  duration: number;
  scale: (t: number) => number;
  opacity?: (t: number) => number;
  onDone?: () => void;
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The ladybug that lives in the "bug hunt" mark. It crawls out and runs off the
 * screen once after load and again when the hunt starts. When a bug is caught,
 * it carries the catch from its "Found" tag into the next slit of the mark.
 * Decorative only; skipped for reduced motion.
 */
export function RunningBug() {
  const { hunting, found, lastCatch } = useBugHunt();
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const wasHunting = useRef(hunting);

  const halt = () => {
    window.clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    ref.current?.classList.remove('is-running');
  };

  const animate = ({ at, duration, scale, opacity = () => 1, onDone }: Run) => {
    const el = ref.current;
    if (!el) return;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - startTime) / duration));
      const p = at(t);
      const a = at(Math.max(0, t - 0.01));
      const b = at(Math.min(1, t + 0.01));
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
      el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${angle}deg) scale(${scale(t)})`;
      el.style.opacity = String(opacity(t));
      if (t < 1) {
        frame.current = requestAnimationFrame(step);
      } else {
        el.classList.remove('is-running');
        onDone?.();
      }
    };
    // Place it first, then show it, so it never flashes where the last run ended.
    step(startTime);
    el.classList.add('is-running');
  };

  /** Out of the mark and off the far edge of the screen. */
  const escape = () => {
    const mark = document.querySelector('.hunt-bar .block-mark');
    if (!mark || reducedMotion()) return;
    halt();

    const box = mark.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x0 = box.left + box.width * 0.5;
    const y0 = box.top + box.height * 0.45;
    const goLeft = x0 > vw / 2;
    const x1 = goLeft ? -80 : vw + 80;
    const dist = Math.abs(x1 - x0);
    // A climb up over the page plus a few side-to-side waves, kept on screen.
    const climb = Math.min(vh * 0.35, 260);
    const waves = Math.max(2, Math.round(dist / 320));
    const amp = Math.min(46, vh * 0.06);

    animate({
      at: (t) => {
        const y = y0 - climb * Math.sin(Math.PI * Math.min(1, t * 1.15)) - amp * Math.sin(2 * Math.PI * waves * t);
        return { x: x0 + (x1 - x0) * t, y: Math.max(24, Math.min(vh - 24, y)) };
      },
      duration: Math.max(1600, (dist / SPEED) * 1000),
      scale: (t) => (t < 0.08 ? 0.35 + (t / 0.08) * 0.65 : 1),
      opacity: (t) => Math.min(1, t / 0.03),
    });
  };

  /** From the "Found" tag of a catch into the slit it lights. */
  const carry = (id: string, count: number) => {
    const tag = document.querySelector(`[data-found-tag="${id}"]`)?.getBoundingClientRect();
    const mark = document.querySelector('.hunt-bar .block-mark');
    let end = mark && slitCenter(mark, count - 1);
    // Nothing to run between: HuntBar's fallback lights the slit.
    if (!tag?.width || !mark || !end) return;

    // A tag that is scrolled out of view starts at the nearest screen edge.
    const start = {
      x: Math.max(24, Math.min(window.innerWidth - 24, tag.left + tag.width / 2)),
      y: Math.max(24, Math.min(window.innerHeight - 24, tag.top + tag.height / 2)),
    };

    animate({
      at: (t) => {
        // Measured as it runs: the bar may still be sliding back after the keyboard closes.
        end = slitCenter(mark, count - 1) ?? end!;
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const dist = Math.hypot(dx, dy) || 1;
        const amp = Math.min(28, dist * 0.08);
        // Sideways sway that fades to nothing at both ends, so it starts and lands exactly.
        const sway = amp * Math.sin(Math.PI * t) * Math.sin(4 * Math.PI * t);
        return { x: start.x + dx * t - (dy / dist) * sway, y: start.y + dy * t + (dx / dist) * sway };
      },
      duration: CARRY_TIME,
      scale: (t) => (t < 0.6 ? 1 : 1 - ((t - 0.6) / 0.4) * 0.6),
      onDone: () => window.dispatchEvent(new CustomEvent(ARRIVED_EVENT, { detail: count })),
    });
  };

  useEffect(() => {
    timer.current = window.setTimeout(escape, START_DELAY);
    return halt;
    // Runs once after the first paint; `escape` reads only refs and the DOM.
  }, []);

  useEffect(() => {
    if (hunting && !wasHunting.current) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(escape, 250);
    }
    wasHunting.current = hunting;
  }, [hunting]);

  useEffect(() => {
    if (!lastCatch) return;
    const count = found.length;
    if (reducedMotion()) {
      window.dispatchEvent(new CustomEvent(ARRIVED_EVENT, { detail: count }));
      return;
    }
    halt();
    // One frame, so the "Found" tag is laid out before it is measured.
    frame.current = requestAnimationFrame(() => carry(lastCatch.id, count));
    return halt;
    // Runs per catch; `found` belongs to the same render as `lastCatch`.
  }, [lastCatch]);

  return (
    <div ref={ref} className="running-bug" aria-hidden="true">
      <Ladybug />
    </div>
  );
}
