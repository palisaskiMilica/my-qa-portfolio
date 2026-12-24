/**
 * Bug-hunt configuration — SPOILERS.
 *
 * Every intentionally planted bug is declared here. Components ask
 * `isBugActive(id)` (see BugHuntContext) before applying their buggy
 * behaviour, and each planted line in a component is marked with
 * `PLANTED BUG: <id>` so it can be found with a single search.
 *
 * How a bug is caught: during the hunt the visitor clicks what looks wrong,
 * or triggers the defect while testing (see `catchRule`). Nothing outside
 * this registry should behave unexpectedly.
 */

export type BugId =
  | 'nav-anchor'
  | 'card-offset'
  | 'email-tld'
  | 'false-success'
  | 'amount-limit'
  | 'tags-clip'
  | 'run-counter'
  | 'cv-focus'
  | 'tagline-drift'
  | 'filter-all';

export interface BugDefinition {
  id: BugId;
  title: string;
  concept: string;
  /** How it was caught: shown only after discovery. */
  catchRule: string;
  explanation: string;
  /** Can only be caught with a keyboard, so it is optional on touch-only devices. */
  needsKeyboard?: boolean;
}

export const BUGS: BugDefinition[] = [
  {
    id: 'nav-anchor',
    title: 'The Mindset link lands on the wrong section',
    concept: 'Link integrity',
    catchRule: 'Caught by using the Mindset link.',
    explanation:
      'It pointed at #toolkit. Copy-pasted anchors are easy to miss, because the page still scrolls somewhere.',
  },
  {
    id: 'card-offset',
    title: 'The Fireside heading is crooked',
    concept: 'Visual regression',
    catchRule: 'Caught by clicking the crooked heading.',
    explanation:
      'Its heading sat too low and visibly tilted next to the other two. This is exactly what visual diffs exist for.',
  },
  {
    id: 'email-tld',
    title: 'The email field accepts an address with no domain ending',
    concept: 'Input validation',
    catchRule: 'Caught by submitting an address like name@company.',
    explanation: 'Without a domain ending the address is unreachable, and the user is never told.',
  },
  {
    id: 'false-success',
    title: 'A failed submit still says ‘Message sent’',
    concept: 'Misleading feedback',
    catchRule: 'Caught by clicking the success message shown next to field errors.',
    explanation: 'Errors and a success message appeared together. People trust the green message and leave.',
  },
  {
    id: 'amount-limit',
    title: '10,000.00 is rejected, though it is the documented maximum',
    concept: 'Boundary value analysis',
    catchRule: 'Caught by sending exactly the documented maximum, 10,000.00.',
    explanation:
      'The limit check used ‘less than’ instead of ‘less than or equal’. Only a test exactly on the boundary shows it.',
  },
  {
    id: 'tags-clip',
    title: 'Technology tags are cut off on narrower screens',
    concept: 'Responsive testing',
    catchRule: 'Caught by tapping a clipped tag row on a narrower screen or window.',
    explanation: 'Below 900px the tag rows stop wrapping and clip the last tags. A full-width desktop window looked perfect.',
  },
  {
    id: 'run-counter',
    title: 'More tests passed than exist',
    concept: 'State management',
    catchRule: 'Caught by clicking the impossible passed count.',
    explanation: 'Each re-run added to the previous count instead of recalculating it, so 249 of 248 tests passed.',
  },
  {
    id: 'cv-focus',
    title: 'The Request CV button hides keyboard focus',
    needsKeyboard: true,
    concept: 'Accessibility: focus visible',
    catchRule: 'Caught by reaching the button with the Tab key.',
    explanation:
      'Its focus outline was removed, so keyboard users lose their place on the button recruiters need most.',
  },
  {
    id: 'tagline-drift',
    title: 'The footer contradicts the headline',
    concept: 'Content consistency',
    catchRule: 'Caught by clicking the footer line.',
    explanation: 'The headline says quality is never accidental; the footer said rarely. Copy drifts when it lives in two places.',
  },
  {
    id: 'filter-all',
    title: 'The All filter shows nothing',
    concept: 'Functional testing',
    catchRule: 'Caught by choosing All.',
    explanation: 'It stored a filter value that no skill matches. The default view worked, which is why it slipped through.',
  },
];

export const BUG_IDS = new Set<string>(BUGS.map((bug) => bug.id));
