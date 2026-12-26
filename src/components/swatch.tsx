/** A hanging lock of hair, drawn once on the server. */
export function Swatch({ colour, seed }: { colour: string; seed: number }) {
  const strands = Array.from({ length: 190 }, (_, i) => {
    const r = (n: number) => {
      const v = Math.sin((i + 1) * n + seed * 17.3) * 43758.5453;
      return v - Math.floor(v);
    };
    const x = 20 + r(12.98) * 160;
    const lock = Math.round(x / 27) * 27;
    const end = x + (lock - x) * 0.6;
    const bend = 9 + seed * 5;
    const bottom = 205 + r(7.7) * 22 + Math.sin(lock + seed * 2) * 16;
    return {
      d: `M${x.toFixed(1)} -4C${(x + bend).toFixed(1)} 65 ${(end - bend).toFixed(1)} 130 ${end.toFixed(1)} ${bottom.toFixed(1)}`,
      mix: Math.round(r(3.1) * 52),
      width: (1 + r(5.3) * 1.9).toFixed(1),
      order: r(3.1),
    };
  }).sort((a, b) => a.order - b.order);
  return (
    <svg viewBox="0 0 200 250" aria-hidden="true" className="w-full">
      <g fill="none" strokeLinecap="round">
        {strands.map((s, i) => (
          <path key={i} d={s.d} strokeWidth={s.width} style={{ stroke: `color-mix(in oklab, ${colour}, ${s.order < 0.5 ? "black" : "white"} ${Math.abs(s.mix - 26)}%)` }} />
        ))}
      </g>
    </svg>
  );
}
