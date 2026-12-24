// Gráfico de linha em SVG puro (sem biblioteca), para poucas dezenas de pontos.

export type Point = { x: string; y: number; label?: string };

export function LineChart({
  points,
  min,
  max,
  unit = '',
  height = 160,
  invert = false,
  title,
}: {
  points: Point[];
  min: number;
  max: number;
  unit?: string;
  height?: number;
  /** true quando menor é melhor (dor, incapacidade): só muda a legenda. */
  invert?: boolean;
  title: string;
}) {
  if (points.length === 0) return <p className="py-6 text-center text-[15px] text-muted-foreground">Sem dados ainda</p>;
  const W = 600;
  const H = height;
  const pad = { l: 32, r: 16, t: 16, b: 28 };
  const span = max - min || 1;
  const xs = (i: number) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (points.length - 1));
  const ys = (v: number) => pad.t + (1 - (Math.min(max, Math.max(min, v)) - min) / span) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p.y)}`).join(' ');
  const area = `${path} L${xs(points.length - 1)},${H - pad.b} L${xs(0)},${H - pad.b} Z`;
  const last = points.length - 1;
  const ticks = [min, min + span / 2, max];
  const every = Math.ceil(points.length / 8);

  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={ys(t)} y2={ys(t)} stroke="hsl(var(--foreground) / 0.08)" />
            <text x={pad.l - 8} y={ys(t) + 4} textAnchor="end" fontSize="11" className="font-mono" fill="hsl(var(--subtle))">
              {Math.round(t * 10) / 10}
            </text>
          </g>
        ))}
        {points.length > 1 && <path d={area} fill="hsl(var(--tape) / 0.08)" />}
        <path d={path} fill="none" stroke="hsl(var(--tape))" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle
              cx={xs(i)}
              cy={ys(p.y)}
              r={i === last ? 5.5 : 3.5}
              fill={i === last ? 'hsl(var(--tape))' : 'hsl(var(--card))'}
              stroke="hsl(var(--tape))"
              strokeWidth={2}
            >
              <title>{`${p.x}: ${p.y}${unit}${p.label ? ` — ${p.label}` : ''}`}</title>
            </circle>
            {i % every === 0 && (
              <text x={xs(i)} y={H - 8} textAnchor="middle" fontSize="11" className="font-mono" fill="hsl(var(--subtle))">
                {p.x}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="sr-only">
        {title}: {points.map((p) => `${p.x} ${p.y}${unit}`).join(', ')}. {invert ? 'Menor é melhor.' : 'Maior é melhor.'}
      </figcaption>
    </figure>
  );
}
