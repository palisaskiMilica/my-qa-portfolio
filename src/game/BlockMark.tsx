/**
 * The "bug hunt" block-letter mark: solid letters, with red only in the closed
 * counters of the b and the g.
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

interface BlockMarkProps {
  ink: string;
  height?: number;
  label?: string;
}

export function BlockMark({ ink, height = 52, label }: BlockMarkProps) {
  return (
    <svg
      className="block-mark"
      viewBox="-0.5 -0.5 144 26"
      shapeRendering="crispEdges"
      style={{ height, width: (height * 144) / 26 }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <g fill={ink}>
        {LETTERS.map((g) => (
          <path key={g.x} d={g.d} transform={`translate(${g.x} 0)`} fillRule="evenodd" />
        ))}
      </g>
      {COUNTERS.map((x) => (
        <rect key={x} x={x} y={6} width={2} height={11} fill={RED} />
      ))}
    </svg>
  );
}
