import { useId } from 'react';

/**
 * The "bug hunt" block-letter mark: solid letters, with red in the closed
 * counters of the b and the g. It is also the progress bar: every caught bug
 * lights one more red slit, left to right.
 * Glyphs are drawn on a 20-unit grid (descender to 25), 2 units apart.
 * Drawn at whole pixels per unit (26 units tall → 52px) with crisp edges so
 * the letters stay sharp.
 */
const GLYPHS: Record<string, [number, string]> = {
  b: [18, 'M0 0H13V3H18V20H0ZM13 6H15V17H13Z'],
  g: [18, 'M0 3H18V25H0V22H15V20H0ZM13 6H15V17H13Z'],
  h: [18, 'M0 0H13V3H18V20H15V6H13V20H0Z'],
  n: [18, 'M0 3H18V20H15V6H13V20H0Z'],
  t: [17, 'M0 0H13V3H17V6H13V17H17V20H0Z'],
  u: [18, 'M0 3H13V17H15V3H18V20H0Z'],
};

function layout(text: string) {
  let x = 0;
  const out: { d: string; x: number }[] = [];
  for (const c of text) {
    if (c === ' ') {
      x += 6;
      continue;
    }
    const [w, d] = GLYPHS[c];
    out.push({ d, x });
    x += w + 2;
  }
  return out;
}

const LETTERS = layout('bug hunt');

/** The enclosed spaces of the b and the g. */
const COUNTERS = [13, 53];
const RED = '#d81e2c';

/** Ten slits, left to right, hidden until lit. They avoid the two red counters above. */
const SLITS: { x: number; y: number; h: number }[] = [
  { x: 5, y: 3, h: 14 }, // b stem
  { x: 25, y: 6, h: 11 }, // u stem
  { x: 33, y: 3, h: 14 }, // u opening
  { x: 45, y: 6, h: 11 }, // g stem
  { x: 71, y: 3, h: 14 }, // h stem
  { x: 79, y: 6, h: 14 }, // h opening
  { x: 99, y: 3, h: 14 }, // u opening
  { x: 111, y: 6, h: 11 }, // n stem
  { x: 119, y: 6, h: 14 }, // n opening
  { x: 131, y: 3, h: 14 }, // t stem
];
export const SLIT_COUNT = SLITS.length;
const SLIT_WIDTH = 2;
const VIEW = { x: -0.5, y: -0.5, w: 144, h: 26 };

/** Where a slit's centre is on screen, at the mark's rendered size. */
export function slitCenter(mark: Element, index: number): { x: number; y: number } | null {
  const slit = SLITS[index];
  const box = mark.getBoundingClientRect();
  if (!slit || !box.width) return null;
  const scale = box.width / VIEW.w;
  return {
    x: box.left + (slit.x + SLIT_WIDTH / 2 - VIEW.x) * scale,
    y: box.top + (slit.y + slit.h / 2 - VIEW.y) * scale,
  };
}

interface BlockMarkProps {
  lit: number;
  /** Blink the newest lit slit: it has just been reached. */
  blink?: boolean;
  ink: string;
  height?: number;
  label?: string;
  /** The hunt is on: the mark glows and a shine runs over the letters. */
  active?: boolean;
}

export function BlockMark({ lit, blink = false, ink, height = 52, label, active = false }: BlockMarkProps) {
  const clipId = useId();
  return (
    <svg
      className={`block-mark${active ? ' is-active' : ''}`}
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      shapeRendering="crispEdges"
      style={{ height, width: (height * VIEW.w) / VIEW.h }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <g fill={ink}>
        {LETTERS.map((g) => (
          <path key={g.x} d={g.d} transform={`translate(${g.x} 0)`} fillRule="evenodd" />
        ))}
      </g>
      {active && (
        <>
          <clipPath id={clipId}>
            {LETTERS.map((g) => (
              <path key={g.x} d={g.d} transform={`translate(${g.x} 0)`} clipRule="evenodd" />
            ))}
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
            <path className="block-mark__shine" d="M8 -1H26L18 26H0Z" fill="#fff" />
          </g>
        </>
      )}
      {COUNTERS.map((x) => (
        <rect key={x} x={x} y={6} width={2} height={11} fill={RED} />
      ))}
      {SLITS.slice(0, lit).map((s, i) => (
        <rect
          key={s.x}
          className={blink && i === lit - 1 ? 'block-mark__slit--new' : undefined}
          x={s.x}
          y={s.y}
          width={SLIT_WIDTH}
          height={s.h}
          fill={RED}
        />
      ))}
    </svg>
  );
}
