# Quality is never accidental.

A portfolio for a Senior QA Engineer in the style of painted sign lettering: a pink
header and intro, a dark hunt bar, red for actions, white for reading, Tomorrow for text,
Martian Mono for code and numbers, and one heavy block-letter mark. A flat red ladybug crawls
out of the "bug hunt" mark and runs off the screen on a wavy path, once after load
and again when the hunt starts (`src/game/RunningBug.tsx`).
The mark spells "bug hunt" in solid block letters, with red inside the b and the g.
When a bug is caught, the ladybug carries it into the mark and one of ten more slits lights red.

Ten bugs are planted on purpose. Visitors start the hunt from the bar at the bottom,
then click whatever looks wrong. Some bugs only show up when you test them, for
example by submitting a form, trying a limit, resizing or using the keyboard.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript, no emit
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

## Contact form

Messages are sent with [Web3Forms](https://web3forms.com). Copy `.env.example` to `.env.local` and
set `VITE_WEB3FORMS_KEY`. For the published site, add a repository variable with the same name
(Settings > Secrets and variables > Actions > Variables). Without a key the form asks visitors to
email instead. Nothing is sent while a bug hunt is running, and the two form bugs only exist then.

## Deploy

Every push to `main` builds the site and publishes it to
https://milicapalisaski.com/ (`.github/workflows/deploy.yml`).

## Link preview and icons

`public/og-image.png` (shown when the site is shared) is rendered from `scripts/og/og-image.html`,
and `public/apple-touch-icon.png` from `public/favicon.svg`. After changing either source:

```bash
npm install --no-save playwright   # needs Google Chrome installed
node scripts/og/render.mjs
```

## Browsers and screens

Laid out for 320px phones up to 3440px ultrawide monitors. Wider screens get a
wider content area and larger type, and the header always lines up with the
content. Built with standard CSS (flex/grid gap, clamp, sticky) and works in current
Chrome, Edge, Firefox and Safari (Safari 14.1+), with fallbacks for older Safari.

## Editing the copy

The site copy lives in `src/data/content.ts`. Components never hard-code it.

`docs/bug-hunt-walkthrough.mp4` shows how to catch all ten bugs (spoilers). It is not part
of the production build.

## Structure

```
src/
  main.tsx                 entry; loads global styles first
  App.tsx                  page composition
  components/              Header, Hero (with the Test run panel), Experience, Mindset,
                           Toolkit (skills + currency API tester), Contact, Footer, Icons
  data/
    content.ts             all copy
    fx.ts                  pure logic of the simulated currency API
  game/
    bugs.ts                bug registry (SPOILERS)
    BugHuntContext.tsx     game state, localStorage persistence, isBugActive(), catchBug()
    Catch.tsx              Catchable (click-to-report wrapper), FoundTag, useMedia
    BlockMark.tsx          the "bug hunt" mark and its ten slits
    HuntBar.tsx/.css       the bar at the bottom: start, progress, log, finish, reset
    HintCard.tsx/.css      the hint card above the bar, and the outline of the third hint
    AllClearDialog.tsx/.css  the popup after the last catch
    RunningBug.tsx/.css    the ladybug: escapes from the mark, carries catches back
  styles/global.css        tokens, fonts, base styles, buttons, fields, tags
```

## How the bug hunt works

- Each planted bug is declared once in `src/game/bugs.ts`.
- A component asks `isBugActive('<id>')` before it does the wrong thing. Every
  planted line is marked `PLANTED BUG: <id>`. Search for that string to see all of them.
- During the hunt, `Catchable` turns suspect text into buttons. Real bugs and decoys
  look the same, so the buttons give nothing away. Clicking a decoy counts as a false
  alarm. A bug that has to be tested is caught the moment its defect happens.
- **Hint** gives up to three hints per bug: where, what to try, the exact answer. The texts and
  the area to outline live with each bug in `bugs.ts`. Every hint revealed is counted. After a
  minute without a catch the button asks for attention, once per catch.
- Catching the last bug opens a celebration popup, once per hunt (`src/game/AllClearDialog.tsx`).
- When a visitor finishes, **Ship the fixes** turns every bug off. This also proves
  that the correct behaviour sits next to each bug.
- On touch-only devices the keyboard-only bug is optional, so the hunt finishes at 9.
- Progress is saved in `localStorage` and validated when it loads. If storage is
  unavailable, the game still works for the visit.

<details>
<summary>Answer key (spoilers)</summary>

| # | Where | What | How it's caught |
|---|---|---|---|
| 1 | Header | The Mindset link goes to the Toolkit section | Use the link |
| 2 | Experience | The Fireside heading is crooked: too low and tilted | Click it |
| 3 | Contact | The email field accepts `name@company` (no domain ending) | Submit such an address |
| 4 | Contact | An invalid submit, empty or with `name@company`, shows "Message sent successfully" | Click the message |
| 5 | Currency API | 10,000.00 is rejected although it is the documented maximum | Send exactly 10,000.00 (there is a quick-fill button; `10000` works too) |
| 6 | Test run panel | At 900px and below the panel is cut off on the right | Tap the cut-off panel on a narrow screen or window |
| 7 | Test run panel | Running twice gives 249 passed out of 248 | Click the passed count |
| 8 | Experience | "Request my full CV" has no keyboard focus outline | Tab to it (Option + Tab also works in Safari) |
| 9 | Footer | "Quality is *rarely* accidental." contradicts the headline | Click it |
| 10 | Toolkit | The "All" filter shows no skills | Choose All |

</details>
