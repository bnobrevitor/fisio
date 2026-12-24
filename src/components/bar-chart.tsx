// Barras agrupadas (receita × despesa por mês) em SVG puro.
import { formatMoney } from '@/lib/domain';

export function BarChart({
  data,
  series,
  title,
}: {
  data: { label: string; values: number[] }[];
  series: { name: string; color: string }[];
  title: string;
}) {
  const W = 600;
  const H = 200;
  const pad = { l: 8, r: 8, t: 10, b: 24 };
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  const groupW = (W - pad.l - pad.r) / Math.max(1, data.length);
  const barW = Math.min(28, (groupW - 12) / series.length);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);

  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="hsl(var(--foreground) / 0.12)" />
        {data.map((d, i) => {
          const gx = pad.l + i * groupW + (groupW - barW * series.length) / 2;
          return (
            <g key={d.label}>
              {d.values.map((v, k) => (
                <rect key={k} x={gx + k * barW} y={y(v)} width={barW - 3} height={H - pad.b - y(v)} rx={Math.min(6, (barW - 3) / 2)} fill={series[k].color}>
                  <title>{`${d.label} · ${series[k].name}: ${formatMoney(v)}`}</title>
                </rect>
              ))}
              <text x={pad.l + i * groupW + groupW / 2} y={H - 7} textAnchor="middle" fontSize="11" className="font-mono" fill="hsl(var(--subtle))">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex gap-4 text-[13px] text-muted-foreground">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-full" style={{ background: s.color }} aria-hidden /> {s.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
