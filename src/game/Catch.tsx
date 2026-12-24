import { useEffect, useState, type ReactNode } from 'react';
import { useBugHunt } from './BugHuntContext';
import type { BugId } from './bugs';

/** The small slim "Found" tag shown next to a caught bug. */
export function FoundTag({ id }: { id: BugId }) {
  const { isFound, fixed } = useBugHunt();
  if (!isFound(id) || fixed) return null;
  return <span className="found-tag" data-found-tag={id}>Found</span>;
}

interface CatchableProps {
  /** The bug this element carries, or none for a decoy ("works as intended"). */
  bug?: BugId;
  /** Extra condition for the bug to be visible right now (e.g. only on small screens). */
  showing?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * During the hunt, wraps content in a button so it can be clicked (or pressed with
 * Enter) as "this looks wrong". Real bugs and decoys look the same, so the button
 * gives nothing away. Outside the hunt it renders a plain span.
 */
export function Catchable({ bug, showing = true, className, children }: CatchableProps) {
  const { hunting, complete, catchBug, falseAlarm, isBugActive, isFound } = useBugHunt();
  if (!hunting || complete) return <span className={className}>{children}</span>;

  const onClick = () => {
    if (bug && showing && isBugActive(bug) && !isFound(bug)) catchBug(bug);
    else if (!bug || !isFound(bug)) falseAlarm();
  };

  return (
    <button type="button" className={`catch ${className ?? ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

/** True while the viewport matches the media query. */
export function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    // Safari before 14 only has the older addListener API.
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, [query]);
  return matches;
}
