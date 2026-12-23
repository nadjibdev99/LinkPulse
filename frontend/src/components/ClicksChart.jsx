import { useId, useState } from 'react';

const X_COORDS = [82, 225, 368, 511, 654, 797, 924];
const POINT_COLORS = ['#2563EB', '#3B5BEB', '#4D52EC', '#5E49ED', '#2563EB', '#6E41ED', '#7C3AED'];

function buildSmoothPath(points) {
  if (!points.length) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function ClicksChart({
  seriesMap,
  period,
  onPeriodChange,
  subtitle = 'Number of clicks on all your links',
  showUtcNote = false,
  empty = false,
  emptyAction,
}) {
  const uid = useId().replace(/:/g, '');
  const lineGradId = `lpLineGrad-${uid}`;
  const areaGradId = `lpAreaGrad-${uid}`;
  const data = seriesMap[period] || seriesMap['7d'];
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const activeIndex = hoveredIndex !== null ? hoveredIndex : data.activeIndex;
  const chartTop = 24;
  const chartBottom = 204;
  const chartHeight = chartBottom - chartTop;

  const points = data.values.map((val, idx) => ({
    x: X_COORDS[idx],
    y: chartBottom - (val / data.yMax) * chartHeight,
    value: val,
    label: data.labels[idx],
  }));

  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartBottom} L ${points[0].x} ${chartBottom} Z`;
  const activePoint = points[activeIndex] || points[0];

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => ({
    y: chartBottom - ratio * chartHeight,
    label: Math.round(data.yMax * ratio).toLocaleString(),
  }));

  const tooltipLeftPct = Math.min(Math.max((activePoint.x / 960) * 100 - 8, 6), 74);

  return (
    <section className="bg-surface rounded-xl border border-outline p-5 sm:p-6 lp-card-shadow flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-headline text-headline-sm text-on-surface">Clicks over time</h2>
          <p className="font-body text-body-sm text-on-surface-muted">{subtitle}</p>
        </div>

        <div
          role="group"
          aria-label="Time range"
          className="inline-flex items-center rounded-lg border border-outline bg-surface-subtle p-1 gap-1"
        >
          {[
            { id: '7d', label: '7 days' },
            { id: '30d', label: '30 days' },
            { id: '90d', label: '90 days' },
          ].map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setHoveredIndex(null);
                  onPeriodChange(opt.id);
                }}
                className={`rounded-sm px-3 py-1.5 font-label text-label-md transition-colors ${
                  active
                    ? 'lp-gradient-bg text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {empty ? (
        emptyAction
      ) : (
        <div className="relative w-full h-[230px] sm:h-[250px] overflow-x-auto">
          <div className="relative min-w-[540px] w-full h-full">
            <svg
              viewBox="0 0 960 240"
              className="w-full h-full overflow-visible"
              aria-label={`Clicks over the last ${period}`}
            >
              <defs>
                <linearGradient id={lineGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
                <linearGradient id={areaGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
                  <stop offset="65%" stopColor="#7C3AED" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Y-Axis Gridlines & Labels */}
              <g fill="#737373" fontSize="12">
                {yTicks.map((tick, idx) => (
                  <g key={tick.label}>
                    <line
                      x1="56"
                      y1={tick.y}
                      x2="940"
                      y2={tick.y}
                      stroke="#E5E5E5"
                      strokeDasharray={idx === yTicks.length - 1 ? undefined : '4 4'}
                    />
                    <text x="44" y={tick.y + 4} textAnchor="end">
                      {tick.label}
                    </text>
                  </g>
                ))}
              </g>

              {/* Vertical guide */}
              <line
                x1={activePoint.x}
                y1={chartTop}
                x2={activePoint.x}
                y2={chartBottom}
                stroke="#2563EB"
                strokeOpacity="0.25"
                strokeDasharray="3 3"
              />

              <path d={areaPath} fill={`url(#${areaGradId})`} />
              <path
                d={linePath}
                fill="none"
                stroke={`url(#${lineGradId})`}
                strokeWidth="2.75"
                strokeLinecap="round"
              />

              {/* Data Points */}
              <g>
                {points.map((pt, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <g
                      key={pt.label}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      {isActive ? (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="6"
                          fill="#2563EB"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                        />
                      ) : (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          fill="#FFFFFF"
                          stroke={POINT_COLORS[idx] || '#2563EB'}
                          strokeWidth="2"
                        />
                      )}
                    </g>
                  );
                })}
              </g>

              {/* X-Axis Labels */}
              <g fill="#737373" fontSize="12" textAnchor="middle">
                {points.map((pt, idx) => (
                  <text
                    key={pt.label}
                    x={pt.x}
                    y="228"
                    fill={idx === activeIndex ? '#0A0A0A' : '#737373'}
                    fontWeight={idx === activeIndex ? 600 : 400}
                  >
                    {pt.label}
                  </text>
                ))}
              </g>
            </svg>

            {/* Floating Tooltip */}
            <div
              style={{ left: `${tooltipLeftPct}%` }}
              className="absolute top-1 bg-surface border border-outline rounded-lg px-3 py-2 lp-tooltip-shadow pointer-events-none flex flex-col gap-0.5 transition-[left] duration-150"
            >
              <span className="font-label text-label-sm text-on-surface-subtle">
                {hoveredIndex !== null ? `${activePoint.label}, 2026` : data.tooltipDate}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
                  {activePoint.value.toLocaleString()} clicks
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showUtcNote && !empty && (
        <p className="font-label text-label-sm text-on-surface-subtle">Dates are shown in UTC.</p>
      )}
    </section>
  );
}
