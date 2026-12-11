import React, { useMemo, useState } from 'react';
import { format, startOfWeek, addDays, subDays } from 'date-fns';
import type { HeatmapData } from '../types/task';
import SpotlightCard from './bits/SpotlightCard';
import CountUp from './bits/CountUp';
import { useBitPalette } from '../context/ThemeContext';

interface HeatmapChartProps {
  data: HeatmapData[];
}

const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

const HeatmapChart: React.FC<HeatmapChartProps> = ({ data }) => {
  const palette = useBitPalette();
  const [hovered, setHovered] = useState<{ date: string; count: number } | null>(null);

  const { weeks, monthLabels, totalYear } = useMemo(() => {
    const dataMap = new Map(data.map((item) => [item.date, item.count]));
    const today = new Date();
    const rawStart = subDays(today, 364);
    const gridStart = startOfWeek(rawStart, { weekStartsOn: 0 });

    const columns: { date: string; count: number; inRange: boolean; month: string }[][] = [];
    const months: { label: string; colIndex: number }[] = [];
    let cursor = gridStart;
    let colIdx = 0;
    let lastMonth = '';
    let yearTotal = 0;

    while (cursor <= today) {
      const col: { date: string; count: number; inRange: boolean; month: string }[] = [];
      for (let row = 0; row < 7; row++) {
        const iso = format(cursor, 'yyyy-MM-dd');
        const inRange = cursor >= rawStart && cursor <= today;
        const count = inRange ? dataMap.get(iso) || 0 : 0;
        if (inRange) yearTotal += count;
        const month = format(cursor, 'MMM');
        if (row === 0 && month !== lastMonth && inRange) {
          months.push({ label: month, colIndex: colIdx });
          lastMonth = month;
        }
        col.push({ date: iso, count, inRange, month });
        cursor = addDays(cursor, 1);
      }
      columns.push(col);
      colIdx++;
    }

    return { weeks: columns, monthLabels: months, totalYear: yearTotal };
  }, [data]);

  const getColor = (count: number, inRange: boolean) => {
    if (!inRange) return 'bg-transparent';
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
      spotlightSize={440}
      className="!rounded-3xl !p-5 sm:!p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[var(--ink)]">
            Productivity Heatmap
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ink-3)]">
            {hovered ? (
              <span className="tnum font-mono text-[var(--ink)]">
                {format(new Date(`${hovered.date}T12:00:00`), 'EEE, MMM d, yyyy')} · {hovered.count}{' '}
                {hovered.count === 1 ? 'task' : 'tasks'}
              </span>
            ) : (
              <span className="tnum">
                <strong className="font-mono text-[var(--ink-2)]">
                  <CountUp to={totalYear} duration={1} />
                </strong>{' '}
                completions across the last 365 days
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-3)]">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="h-2.5 w-2.5 rounded-[2px] bg-slate-200/80 dark:bg-white/[0.05]" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-blue-500/30" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-blue-500/55" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-blue-500/80" />
            <div className="h-2.5 w-2.5 rounded-[2px] bg-[#4f8dff]" />
          </div>
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1 custom-scrollbar">
        <div className="inline-flex min-w-full flex-col">
          {/* Month axis */}
          <div className="mb-1.5 flex pl-8 text-[10px] font-medium text-[var(--ink-3)]">
            <div
              className="grid flex-1 gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))` }}
            >
              {weeks.map((_, idx) => {
                const match = monthLabels.find((m) => m.colIndex === idx);
                return (
                  <span key={idx} className="truncate leading-none">
                    {match ? match.label : ''}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2">
            {/* Day labels */}
            <div className="grid w-6 shrink-0 grid-rows-7 gap-[3px] text-[10px] text-[var(--ink-3)]">
              {WEEKDAY_LABELS.map((label, idx) => (
                <span key={idx} className="flex items-center leading-none">
                  {label}
                </span>
              ))}
            </div>

            {/* 7 x N calendar matrix */}
            <div
              className="grid flex-1 gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(10px, 1fr))` }}
            >
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                  {week.map((cell) =>
                    cell.inRange ? (
                      <button
                        key={cell.date}
                        type="button"
                        onMouseEnter={() => setHovered({ date: cell.date, count: cell.count })}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered({ date: cell.date, count: cell.count })}
                        onBlur={() => setHovered(null)}
                        aria-label={`${cell.date}: ${cell.count} tasks completed`}
                        className={`aspect-square w-full min-w-[10px] rounded-[2.5px] transition-transform duration-150 hover:scale-125 hover:ring-2 hover:ring-[var(--to)] focus-visible:ring-2 focus-visible:ring-[var(--to)] focus-visible:outline-none ${getColor(
                          cell.count,
                          cell.inRange,
                        )}`}
                      />
                    ) : (
                      <span key={cell.date} className="aspect-square w-full min-w-[10px]" aria-hidden="true" />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
};

export default HeatmapChart;
