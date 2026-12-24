import { useEffect, useRef } from 'react';
import { useBugHunt } from './BugHuntContext';
import './RunningBug.css';

/** A flat, top-down beetle drawn facing up: big eyes, long antennae, striped back. */
export function Beetle() {
  return (
    <svg className="beetle" viewBox="0 0 40 58" aria-hidden="true" focusable="false">
      <g className="beetle__antennae" fill="none" stroke="#171410" strokeWidth="1.6" strokeLinecap="round">
        <path d="M16 11C12 6 8 4 5 1" />
        <path d="M24 11C28 6 32 4 35 1" />
      </g>
      <g className="beetle__legs beetle__legs--a" fill="none" stroke="#171410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 23 7 19 5 14" />
        <path d="M28 33 35 34 37 39" />
        <path d="M13 43 7 48 6 54" />
      </g>
      <g className="beetle__legs beetle__legs--b" fill="none" stroke="#171410" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M27 23 33 19 35 14" />
        <path d="M12 33 5 34 3 39" />
        <path d="M27 43 33 48 34 54" />
      </g>
      <path
        d="M20 22C10 22 9 34 10.5 43 12 50 17 53 20 53 23 53 28 50 29.5 43 31 34 30 22 20 22Z"
        fill="#3fae4a"
        stroke="#171410"
        strokeWidth="1.6"
      />
      <path d="M15.5 26C13 34 13.5 43 17 49M24.5 26C27 34 26.5 43 23 49" fill="none" stroke="#a6e06e" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 23V52" stroke="#171410" strokeWidth="1.4" />
      <ellipse cx="20" cy="20" rx="8" ry="4.2" fill="#1f5e2a" stroke="#171410" strokeWidth="1.6" />
      <ellipse cx="20" cy="15" rx="6.5" ry="4.6" fill="#1f5e2a" stroke="#171410" strokeWidth="1.6" />
      <circle cx="15.5" cy="11.5" r="4.4" fill="#fff" stroke="#171410" strokeWidth="1.5" />
      <circle cx="24.5" cy="11.5" r="4.4" fill="#fff" stroke="#171410" strokeWidth="1.5" />
      <circle className="beetle__pupil" cx="16" cy="11" r="2" fill="#171410" />
      <circle className="beetle__pupil" cx="24" cy="11" r="2" fill="#171410" />
    </svg>
  );
}

const SPEED = 360; // px per second
const START_DELAY = 1200;

/**
 * Lets the beetle crawl out of the "bug hunt" mark in the bottom bar and run
 * off the far edge of the screen along a wavy path. Runs once after load and
 * again each time the hunt starts. Decorative only; skipped for reduced motion.
 */
export function RunningBug() {
  const { hunting } = useBugHunt();
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const wasHunting = useRef(hunting);

  const run = () => {
    const el = ref.current;
    const mark = document.querySelector('.hunt-bar .block-mark');
    if (!el || !mark) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(frame.current);

    const box = mark.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x0 = box.left + box.width * 0.5;
    const y0 = box.top + box.height * 0.45;
    const goLeft = x0 > vw / 2;
    const x1 = goLeft ? -80 : vw + 80;
    const dist = Math.abs(x1 - x0);
    const duration = Math.max(1600, (dist / SPEED) * 1000);
    // A climb up over the page plus a few side-to-side waves, kept on screen.
    const climb = Math.min(vh * 0.35, 260);
    const waves = Math.max(2, Math.round(dist / 320));
    const amp = Math.min(46, vh * 0.06);

    const at = (t: number) => {
      const x = x0 + (x1 - x0) * t;
      const y = y0 - climb * Math.sin(Math.PI * Math.min(1, t * 1.15)) - amp * Math.sin(2 * Math.PI * waves * t);
      return { x, y: Math.max(24, Math.min(vh - 24, y)) };
    };

    el.classList.add('is-running');
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const p = at(t);
      const q = at(Math.min(1, t + 0.01));
      const angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 90;
      const scale = t < 0.08 ? 0.35 + (t / 0.08) * 0.65 : 1;
      el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${angle}deg) scale(${scale})`;
      el.style.opacity = t < 0.03 ? String(t / 0.03) : '1';
      if (t < 1) frame.current = requestAnimationFrame(step);
      else el.classList.remove('is-running');
    };
    frame.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    timer.current = window.setTimeout(run, START_DELAY);
    return () => {
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    };
    // Runs once after the first paint; `run` reads only refs and the DOM.
  }, []);

  useEffect(() => {
    if (hunting && !wasHunting.current) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(run, 250);
    }
    wasHunting.current = hunting;
  }, [hunting]);

  return (
    <div ref={ref} className="running-bug" aria-hidden="true">
      <Beetle />
    </div>
  );
}
