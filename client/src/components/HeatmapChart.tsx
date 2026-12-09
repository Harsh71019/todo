import React from 'react';
import { format } from 'date-fns';
import type { HeatmapData } from '../types/task';
import SpotlightCard from './bits/SpotlightCard';
import { useBitPalette } from '../context/ThemeContext';

interface HeatmapChartProps {
  data: HeatmapData[];
}

const HeatmapChart: React.FC<HeatmapChartProps> = ({ data }) => {
  const palette = useBitPalette();

  const days: string[] = [];
  const today = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(format(d, 'yyyy-MM-dd'));
  }

  const dataMap = new Map(data.map((item) => [item.date, item.count]));

  const getColor = (count: number) => {
    if (count === 0) return 'bg-slate-200/80 dark:bg-white/[0.05]';
    if (count < 3) return 'bg-blue-500/30';
    if (count < 6) return 'bg-blue-500/55';
    if (count < 10) return 'bg-blue-500/80';
    return 'bg-[#4f8dff]';
  };

  return (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor="rgba(79, 141, 255, 0.18)"
      intensity={0.7}
      spotlightSize={420}
      className="!rounded-3xl !p-5 sm:!p-6 !overflow-visible"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[var(--ink)]">
            Productivity Heatmap
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ink-3)]">
            Daily task completions across the last 365 days
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-3)]">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="h-2.5 w-2.5 rounded-[2px] bg-slate-200/70 dark:bg-white/[0.04]" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-blue-500/30" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-blue-500/55" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-blue-500/80" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-[#4f8dff]" />
          </div>
          <span>More</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1">
        {days.map((date) => {
          const count = dataMap.get(date) || 0;
          return (
            <div
              key={date}
              className={`group relative h-3 w-3 cursor-help rounded-[2px] transition hover:ring-2 hover:ring-[var(--to)] ${getColor(count)}`}
              title={`${date}: ${count} tasks completed`}
            >
              <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 group-hover:block">
                <div className="whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--panel-solid)] px-2 py-1 font-mono text-[10px] text-[var(--ink)] shadow-xl">
                  {date}: {count}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SpotlightCard>
  );
};

export default HeatmapChart;
