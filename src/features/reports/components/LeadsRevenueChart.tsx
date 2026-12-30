import { useState } from 'react'
import type { DashboardSeriesPoint } from '../types'

interface LeadsRevenueChartProps {
  series: DashboardSeriesPoint[]
  totalLabel: string
}

const inrCompact = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function LeadsRevenueChart({ series, totalLabel }: LeadsRevenueChartProps) {
  const [metric, setMetric] = useState<'new_leads' | 'revenue_won'>('new_leads')
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const width = 760
  const height = 220
  const padLeft = 52
  const padRight = 16
  const padTop = 20
  const padBottom = 16
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const values = series.map((pt) => (metric === 'new_leads' ? pt.new_leads : pt.revenue_won))
  const rawMax = Math.max(0, ...values)
  const yMax = rawMax > 0 ? Math.ceil(rawMax * 1.15) : metric === 'new_leads' ? 10 : 100000

  const coords = series.map((pt, idx) => {
    const x =
      series.length <= 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (series.length - 1)) * plotW
    const val = metric === 'new_leads' ? pt.new_leads : pt.revenue_won
    const y = padTop + plotH - (val / yMax) * plotH
    return { x, y, pt, val }
  })

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ')

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : ''

  const yTicks = [1, 0.66, 0.33, 0].map((ratio) => {
    const value = Math.round(yMax * ratio)
    const label =
      metric === 'revenue_won' && value >= 1000
        ? `₹${Math.round(value / 1000)}k`
        : metric === 'revenue_won'
          ? `₹${value}`
          : String(value)
    return {
      y: padTop + plotH - ratio * plotH,
      label,
    }
  })

  const activeIdx =
    hoverIndex !== null && hoverIndex < coords.length
      ? hoverIndex
      : coords.length > 0
        ? coords.length - 1
        : null

  const activePoint = activeIdx !== null ? coords[activeIdx] : null

  // Pick up to 6 evenly spaced X-axis labels
  const xLabelIndices =
    series.length <= 6
      ? series.map((_, idx) => idx)
      : [0, 1, 2, 3, 4, 5].map((step) => Math.round((step / 5) * (series.length - 1)))

  return (
    <div className="bg-white dark:bg-[#000000] border border-[#E5E7EB] dark:border-[#1A1A1F] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
      <div className="h-11 px-5 border-b border-[#E5E7EB] dark:border-[#1A1A1F] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">
            {metric === 'new_leads' ? 'Leads Over Time' : 'Revenue Won Over Time'}
          </span>
          <span className="text-xs text-gray-400 dark:text-zinc-500 hidden sm:inline">({totalLabel})</span>
        </div>

        <div className="inline-flex items-center text-[11px] bg-gray-100 dark:bg-[#101114] border border-gray-200 dark:border-[#1A1A1F] rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => setMetric('new_leads')}
            className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
              metric === 'new_leads'
                ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
            }`}
          >
            Leads
          </button>
          <button
            type="button"
            onClick={() => setMetric('revenue_won')}
            className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
              metric === 'revenue_won'
                ? 'bg-white dark:bg-[#000000] text-[#E84606] dark:text-[#FF6838] font-semibold'
                : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100'
            }`}
          >
            Revenue
          </button>
        </div>
      </div>

      <div className="p-5">
        {series.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center text-xs text-gray-400">
            No time-series data for the selected window.
          </div>
        ) : (
          <div className="relative w-full">
            {activePoint && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E84606]/40 bg-[#FFF5F0] dark:bg-[#1C0B05] px-2.5 py-0.5 font-mono text-[11px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E84606]" />
                  <span className="font-semibold text-gray-900 dark:text-zinc-100">
                    {activePoint.pt.label}:
                  </span>
                  <span className="text-[#E84606] dark:text-[#FF6838] font-semibold">
                    {activePoint.pt.new_leads} leads • {activePoint.pt.deals_won} won ({inrCompact.format(activePoint.pt.revenue_won)})
                  </span>
                </div>
                <span className="font-mono text-[11px] text-gray-400">Business TZ: IST (UTC+5:30)</span>
              </div>
            )}

            <svg
              className="w-full h-[210px] overflow-visible select-none"
              viewBox={`0 0 ${width} ${height}`}
              onMouseLeave={() => setHoverIndex(null)}
            >
              <defs>
                <linearGradient id="phase4ChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E84606" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#E84606" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={width - padRight}
                    y2={tick.y}
                    stroke="currentColor"
                    className="text-gray-200 dark:text-[#1A1A1F]"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    fill="currentColor"
                    className="text-gray-400 dark:text-zinc-500 font-mono text-[11px]"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {coords.length > 1 && <path d={areaPath} fill="url(#phase4ChartFill)" />}
              {coords.length > 1 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#E84606"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {activePoint && (
                <>
                  <line
                    x1={activePoint.x}
                    y1={padTop}
                    x2={activePoint.x}
                    y2={padTop + plotH}
                    stroke="#E84606"
                    strokeDasharray="3,3"
                    strokeWidth="1"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="4.5"
                    fill="#000000"
                    stroke="#E84606"
                    strokeWidth="2.5"
                  />
                </>
              )}

              {/* Hover hit targets */}
              {coords.map((c, idx) => {
                const sliceW = series.length <= 1 ? plotW : plotW / series.length
                return (
                  <rect
                    key={c.pt.date}
                    x={Math.max(padLeft, c.x - sliceW / 2)}
                    y={padTop}
                    width={sliceW}
                    height={plotH}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoverIndex(idx)}
                  />
                )
              })}
            </svg>

            <div className="flex justify-between pl-12 pr-3 pt-1 font-mono text-[11px] text-gray-400 dark:text-zinc-500">
              {xLabelIndices.map((idx) => (
                <span key={idx}>{series[idx]?.label}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
