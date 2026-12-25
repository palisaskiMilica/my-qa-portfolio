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
  | 'runner-clip'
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
  /** Three steps: where to look, what to try, the exact answer. */
  hints: [string, string, string];
  /** CSS selector of the area the third hint scrolls to and outlines. */
  hintTarget: string;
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
    hints: [
      'Start at the very top.',
      'Do all the menu links go where they say?',
      'Click Mindset in the menu and see where you land.',
    ],
    hintTarget: '.header__nav',
  },
  {
    id: 'card-offset',
    title: 'The Fireside heading is crooked',
    concept: 'Visual regression',
    catchRule: 'Caught by clicking the crooked heading.',
    explanation:
      'Its heading sat too low and visibly tilted next to the other two. This is exactly what visual diffs exist for.',
    hints: [
      'Look at the Experience section.',
      'One entry doesn’t line up with the others.',
      'Click the Fireside heading.',
    ],
    hintTarget: '#experience .exp-list',
  },
  {
    id: 'email-tld',
    title: 'The email field accepts an address with no domain ending',
    concept: 'Input validation',
    catchRule: 'Caught by submitting an address like name@company.',
    explanation: 'Without a domain ending the address is unreachable, and the user is never told.',
    hints: [
      'The contact form has more than one problem.',
      'What counts as a valid email address?',
      'Submit the form with an email like name@company.',
    ],
    hintTarget: '.contact-form',
  },
  {
    id: 'false-success',
    title: 'A failed submit still says ‘Message sent’',
    concept: 'Misleading feedback',
    catchRule: 'Caught by clicking the success message after a submit that should have failed.',
    explanation: 'The form said ‘Message sent successfully’ when nothing was sent. People trust that message and leave.',
    hints: [
      'Try the contact form the lazy way.',
      'Submit it empty, and read every message you get.',
      'After an empty submit, click ‘Message sent successfully.’',
    ],
    hintTarget: '.contact-form',
  },
  {
    id: 'amount-limit',
    title: '10,000.00 is rejected, though it is the documented maximum',
    concept: 'Boundary value analysis',
    catchRule: 'Caught by sending exactly the documented maximum, 10,000.00.',
    explanation:
      'The limit check used ‘less than’ instead of ‘less than or equal’. Only a test exactly on the boundary shows it.',
    hints: [
      'The currency API tester has rules. Test their edges.',
      'Check the accepted range under the amount field.',
      'Send exactly 10,000.00.',
    ],
    hintTarget: '.api',
  },
  {
    id: 'runner-clip',
    title: 'The Test run panel is cut off on small screens',
    concept: 'Responsive testing',
    catchRule: 'Caught by tapping the cut-off panel on a narrow screen or window.',
    explanation:
      'Below 900px the panel kept its fixed desktop width, so its right side was clipped: the Total column and the status badge disappeared. Desktop looked perfect.',
    hints: [
      'Not everything breaks on a big screen.',
      'Make the window narrow (or use a phone) and look at the Test run panel.',
      'Tap the Test run panel where it’s cut off.',
    ],
    hintTarget: '.run',
  },
  {
    id: 'run-counter',
    title: 'More tests passed than exist',
    concept: 'State management',
    catchRule: 'Caught by clicking the impossible passed count.',
    explanation: 'Each re-run added to the previous count instead of recalculating it, so 249 of 248 tests passed.',
    hints: [
      'The test run panel isn’t as reliable as it looks.',
      'Run it more than once, and do the maths.',
      'Run it twice, then click the passed count.',
    ],
    hintTarget: '.run',
  },
  {
    id: 'cv-focus',
    title: 'The Request CV button hides keyboard focus',
    needsKeyboard: true,
    concept: 'Accessibility: focus visible',
    catchRule: 'Caught by reaching the button with the Tab key.',
    explanation:
      'Its focus outline was removed, so keyboard users lose their place on the button recruiters need most.',
    hints: [
      'Put the mouse away.',
      'Use the Tab key to move through Experience. In Safari, Option + Tab works too.',
      'Tab to ‘Request my full CV’ and watch for the focus outline.',
    ],
    hintTarget: '.exp-cv',
  },
  {
    id: 'tagline-drift',
    title: 'The footer contradicts the headline',
    concept: 'Content consistency',
    catchRule: 'Caught by clicking the footer line.',
    explanation: 'The headline says quality is never accidental; the footer said rarely. Copy drifts when it lives in two places.',
    hints: [
      'Read the page to the very end.',
      'Does the footer agree with the headline?',
      'Click the footer line.',
    ],
    hintTarget: '.footer',
  },
  {
    id: 'filter-all',
    title: 'The All filter shows nothing',
    concept: 'Functional testing',
    catchRule: 'Caught by choosing All.',
    explanation: 'It stored a filter value that no skill matches. The default view worked, which is why it slipped through.',
    hints: [
      'The Toolkit filters deserve a click or two.',
      'Pick a filter, then go back to everything.',
      'Choose a filter, then All.',
    ],
    hintTarget: '#toolkit .chips',
  },
];

export const BUG_IDS = new Set<string>(BUGS.map((bug) => bug.id));
