import { useState } from 'react';
import type { DailyAnalyticsPoint, HourlyTrafficPoint } from '../../../types/dashboard';

interface CallVolumeTrendChartProps {
  data: DailyAnalyticsPoint[];
}

export function CallVolumeTrendChart({ data }: CallVolumeTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center text-xs text-[#94A3B8]">
        No daily call series available for the selected range.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.totalCalls), 20);
  const chartHeight = 190;
  const topPad = 14;
  const bottomPad = 28;
  const plotHeight = chartHeight - topPad - bottomPad;
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1];

  return (
    <div>
      {/* Chart Inspection Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-5 text-[#94A3B8]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-white/25" aria-hidden="true" />
            <span>Incoming Calls</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
            <span>WhatsApp Delivered</span>
          </span>
        </div>

        {activePoint && (
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums text-[#CBD5E1]">
            <span className="text-[#94A3B8]">{activePoint.dateLabel}</span>
            <span>Calls: {activePoint.totalCalls}</span>
            <span className="text-emerald-400">Delivered: {activePoint.whatsappDelivered}</span>
            <span className="text-amber-400">Missed: {activePoint.missedCalls}</span>
          </div>
        )}
      </div>

      {/* Responsive SVG Bar Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${Math.max(data.length * 46, 520)} ${chartHeight}`}
          className="h-52 w-full min-w-[460px]"
          role="img"
          aria-label="Daily incoming calls and WhatsApp messages delivered"
        >
          {/* Horizontal gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = topPad + plotHeight * (1 - ratio);
            const gridVal = Math.round(maxVal * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={32}
                  y1={y}
                  x2={Math.max(data.length * 46, 520) - 8}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="2 3"
                />
                <text
                  x={26}
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {gridVal}
                </text>
              </g>
            );
          })}

          {data.map((point, index) => {
            const slotWidth = (Math.max(data.length * 46, 520) - 44) / data.length;
            const groupX = 36 + index * slotWidth + slotWidth * 0.2;
            const barW = Math.min(12, slotWidth * 0.28);
            const callsH = (point.totalCalls / maxVal) * plotHeight;
            const waH = (point.whatsappDelivered / maxVal) * plotHeight;
            const isHovered = hoveredIdx === index;

            return (
              <g
                key={point.isoDate}
                onMouseEnter={() => setHoveredIdx(index)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {isHovered && (
                  <rect
                    x={36 + index * slotWidth}
                    y={topPad}
                    width={slotWidth}
                    height={plotHeight}
                    fill="rgba(255,255,255,0.03)"
                    rx={4}
                  />
                )}
                <rect
                  x={groupX}
                  y={topPad + plotHeight - callsH}
                  width={barW}
                  height={Math.max(callsH, 2)}
                  fill={isHovered ? 'rgba(226,232,240,0.45)' : 'rgba(226,232,240,0.25)'}
                  rx={2}
                />
                <rect
                  x={groupX + barW + 3}
                  y={topPad + plotHeight - waH}
                  width={barW}
                  height={Math.max(waH, 2)}
                  fill={isHovered ? '#34D399' : '#10B981'}
                  rx={2}
                />
                <text
                  x={groupX + barW}
                  y={chartHeight - 8}
                  textAnchor="middle"
                  fill={isHovered ? '#F3F6FA' : '#94A3B8'}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {point.dateLabel.replace(' Nov', '')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface HourlyDistributionChartProps {
  data: HourlyTrafficPoint[];
}

export function HourlyDistributionChart({ data }: HourlyDistributionChartProps) {
  const maxVal = Math.max(...data.map((item) => item.calls), 10);

  return (
    <div className="space-y-3">
      {data.map((slot) => {
        const callPct = Math.round((slot.calls / maxVal) * 100);
        const replyPct = Math.round((slot.automatedReplies / maxVal) * 100);
        return (
          <div key={slot.hourLabel} className="grid grid-cols-12 items-center gap-3 text-xs">
            <span className="col-span-3 font-mono text-[#94A3B8] tabular-nums">
              {slot.hourLabel}
            </span>
            <div className="col-span-6 space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-sm bg-white/5">
                <div
                  className="h-full bg-white/30"
                  style={{ width: `${callPct}%` }}
                />
              </div>
              <div className="h-2 w-full overflow-hidden rounded-sm bg-white/5">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${replyPct}%` }}
                />
              </div>
            </div>
            <span className="col-span-3 text-right font-mono text-[#CBD5E1] tabular-nums">
              {slot.calls} / {slot.automatedReplies}
            </span>
          </div>
        );
      })}
      <p className="pt-2 text-[11px] text-[#94A3B8]">
        IST Call Volume (gray) vs. Automated WhatsApp Replies (emerald).
      </p>
    </div>
  );
}
