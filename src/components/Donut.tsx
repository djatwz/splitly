import { useState } from 'react';

export interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
  display: string;
}

interface Props {
  slices: Slice[];
  centerLabel: string;
  centerValue: string;
}

const R = 70;
const STROKE = 22;
const C = 2 * Math.PI * R;
const GAP = 2.5;

/** Hand-rolled SVG donut. Hover or focus a segment (or legend row) to read it in the centre. */
export function Donut({ slices, centerLabel, centerValue }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const multi = slices.length > 1;
  let offset = 0;
  const cur = slices.find((s) => s.key === active);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <svg viewBox="0 0 180 180" className="h-48 w-48 shrink-0" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
        <circle cx="90" cy="90" r={R} fill="none" stroke="rgb(var(--sunken))" strokeWidth={STROKE} />
        <g transform="rotate(-90 90 90)">
          {slices.map((s) => {
            const len = (s.value / total) * C;
            const dash = Math.max(0.5, len - (multi ? GAP : 0));
            const el = (
              <circle
                key={s.key}
                cx="90"
                cy="90"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={active === s.key ? STROKE + 4 : STROKE}
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-offset}
                className="cursor-pointer transition-[stroke-width,opacity] duration-200"
                opacity={active && active !== s.key ? 0.35 : 1}
                onMouseEnter={() => setActive(s.key)}
                onMouseLeave={() => setActive(null)}
              >
                <title>{`${s.label}: ${s.display}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
        </g>
        <text x="90" y="84" textAnchor="middle" className="fill-muted font-sans text-[11px] font-semibold">
          {cur ? cur.label : centerLabel}
        </text>
        <text x="90" y="104" textAnchor="middle" className="num fill-ink font-display text-[17px] font-extrabold">
          {cur ? cur.display : centerValue}
        </text>
      </svg>

      <ul className="flex w-full flex-col gap-1">
        {slices.map((s) => (
          <li key={s.key}>
            <button
              type="button"
              className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-sunken ${
                active === s.key ? 'bg-sunken' : ''
              }`}
              onMouseEnter={() => setActive(s.key)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s.key)}
              onBlur={() => setActive(null)}
            >
              <span className="h-3 w-3 shrink-0 rounded-[4px]" style={{ background: s.color }} aria-hidden="true" />
              <span className="flex-1 font-medium">{s.label}</span>
              <span className="num text-muted">{Math.round((s.value / total) * 100)}%</span>
              <span className="num w-28 text-right font-semibold">{s.display}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
