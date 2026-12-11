import { useState, useEffect, type ReactNode } from 'react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import * as taskApi from '../services/taskApi';
import * as focusApi from '../services/focusApi';
import type { FocusTodayStats, FocusWeeklyStat, FocusByTaskStat } from '../types/focusSession';
import type {
  StatsOverview,
  WeeklyActivity,
  MonthlyTrend,
  PriorityBreakdown,
  DayOfWeekStats,
  VelocityStats,
  HeatmapData,
  TimeOfDayStats,
  FocusDriftStats,
  TagEfficiencyStats,
} from '../types/task';
import StatCard from '../components/StatCard';
import HeatmapChart from '../components/HeatmapChart';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import DecryptedText from '../components/bits/DecryptedText';
import SpotlightCard from '../components/bits/SpotlightCard';
import SloshGauge from '../components/bits/SloshGauge';
import CountUp from '../components/bits/CountUp';
import LatticeLoader from '../components/bits/LatticeLoader';
import RubberSegment from '../components/bits/RubberSegment';
import AnimatedList, { type AnimatedListEntry } from '../components/bits/AnimatedList';
import { useBitPalette, useTheme } from '../context/ThemeContext';

function ChartCard({
  title,
  subtitle,
  spotlight = 'rgba(79, 141, 255, 0.18)',
  className = '',
  children,
}: {
  title: string;
  subtitle?: string;
  spotlight?: string;
  className?: string;
  children: ReactNode;
}) {
  const palette = useBitPalette();
  return (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={spotlight}
      intensity={0.7}
      spotlightSize={420}
      className={`!rounded-3xl !p-5 sm:!p-6 ${className}`}
    >
      <div className="mb-5">
        <h3 className="text-base font-semibold tracking-tight text-[var(--ink)]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[var(--ink-3)]">{subtitle}</p>}
      </div>
      {children}
    </SpotlightCard>
  );
}

const DashboardPage = () => {
  const { isDark } = useTheme();
  const palette = useBitPalette();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<StatsOverview | null>(null);
  const [weekly, setWeekly] = useState<WeeklyActivity[]>([]);
  const [monthly, setMonthly] = useState<MonthlyTrend[]>([]);
  const [priority, setPriority] = useState<PriorityBreakdown[]>([]);
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeekStats[]>([]);
  const [velocity, setVelocity] = useState<VelocityStats[]>([]);
  const [heatmap, setHeatmap] = useState<HeatmapData[]>([]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayStats[]>([]);
  const [focusDrift, setFocusDrift] = useState<FocusDriftStats[]>([]);
  const [tagEfficiency, setTagEfficiency] = useState<TagEfficiencyStats[]>([]);
  const [focusToday, setFocusToday] = useState<FocusTodayStats | null>(null);
  const [focusWeekly, setFocusWeekly] = useState<FocusWeeklyStat[]>([]);
  const [focusByTask, setFocusByTask] = useState<FocusByTaskStat[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sectionView, setSectionView] = useState<'all' | 'focus' | 'velocity'>('all');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const [
          oData,
          wData,
          mData,
          pData,
          ,
          dData,
          vData,
          hData,
          todData,
          fdData,
          teData,
          ftData,
          fwData,
          fbtData,
        ] = await Promise.all([
          taskApi.getStatsOverview(),
          taskApi.getWeeklyActivity(),
          taskApi.getMonthlyTrend(),
          taskApi.getPriorityBreakdown(),
          taskApi.getTagsBreakdown(),
          taskApi.getDayOfWeekStats(),
          taskApi.getVelocityStats(),
          taskApi.getHeatmapStats(),
          taskApi.getTimeOfDayStats(),
          taskApi.getFocusDriftStats(),
          taskApi.getTagEfficiencyStats(),
          focusApi.getFocusToday(),
          focusApi.getFocusWeekly(),
          focusApi.getFocusByTask(),
        ]);
        setOverview(oData);
        setWeekly(wData);
        setMonthly(mData);
        setPriority(pData);
        setDayOfWeek(dData);
        setVelocity(vData);
        setHeatmap(hData);
        setTimeOfDay(todData);
        setFocusDrift(fdData);
        setTagEfficiency(teData);
        setFocusToday(ftData);
        setFocusWeekly(fwData);
        setFocusByTask(fbtData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-9 w-56 rounded-xl bg-[var(--panel-elevated)] animate-pulse" />
            <div className="h-4 w-72 rounded bg-[var(--panel-elevated)] animate-pulse" />
          </div>
          <LatticeLoader
            label="Crunching telemetry"
            pattern="pulse"
            grid={4}
            shape="round"
            color="var(--down)"
            cellSize={4}
            gap={2}
            showTimer={false}
            className="text-xs font-medium text-[var(--ink-3)]"
          />
        </div>
        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <SpotlightCard key={i} theme={palette.theme} className="!h-28 !rounded-3xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SpotlightCard theme={palette.theme} className="!h-80 !rounded-3xl animate-pulse" />
          <SpotlightCard theme={palette.theme} className="!h-80 !rounded-3xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <SpotlightCard theme={palette.theme} spotlightColor="rgba(244, 63, 94, 0.2)" className="!rounded-3xl !p-12 text-center">
        <h2 className="mb-2 text-xl font-semibold text-[var(--ink)]">Error Loading Dashboard</h2>
        <p className="text-sm text-[var(--ink-3)]">{error}</p>
      </SpotlightCard>
    );
  }

  const formatFocusTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
  };

  const PRIORITY_COLORS = {
    low: '#2dd4a0',
    medium: '#ffb347',
    high: '#f43f5e',
  };

  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)';
  const tickFill = isDark ? '#737a8c' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#10121a' : '#ffffff',
    borderRadius: '12px',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)'}`,
    color: isDark ? '#f2f3f7' : '#0f172a',
    fontSize: '12px',
  };

  const syncedAt = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

  const focusTaskItems: AnimatedListEntry[] = focusByTask.slice(0, 5).map((t, i) => ({
    id: t.taskId,
    icon: <span className="font-mono text-xs font-bold text-[var(--down)]">#{i + 1}</span>,
    title: t.title,
    description: t.pomodoros > 0 ? `${t.pomodoros} pomodoro${t.pomodoros === 1 ? '' : 's'} · deep focus` : 'Deep focus',
    meta: formatFocusTime(t.totalSeconds),
  }));

  return (
    <div className="pb-10">
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <BlurText
            text="Analytics"
            animateBy="words"
            direction="top"
            delay={70}
            className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl"
          />
          <div className="mt-3 flex items-center gap-3">
            <span className="live-dot text-[var(--down)]" aria-hidden="true" />
            <ShinyText
              text="Habits, completion velocity, and deep focus telemetry"
              speed={3}
              color={palette.muted}
              shineColor={palette.ink}
              className="text-base font-medium"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <RubberSegment
            items={[
              { value: 'all', label: 'All' },
              { value: 'focus', label: 'Focus' },
              { value: 'velocity', label: 'Velocity' },
            ]}
            value={sectionView}
            onChange={(v) => setSectionView(v as 'all' | 'focus' | 'velocity')}
            size="sm"
            trackColor={palette.track}
            thumbColor={palette.thumb}
            textColor={palette.muted}
            activeTextColor={palette.activeInk}
            aria-label="Filter analytics sections"
          />
          <div className="tnum font-mono text-xs text-[var(--ink-3)]">
            synced <DecryptedText text={syncedAt} animateOn="view" speed={45} maxIterations={12} characters="0123456789:" className="text-[var(--ink-2)]" />
          </div>
        </div>
      </header>

      {/* Top KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          featured
          title="Current Streak"
          value={`${overview.currentStreak} days`}
          subtitle="Consecutive days with completions"
          color="amber"
        />
        <StatCard
          featured
          title="Completed Today"
          value={overview.completedToday}
          subtitle={`${overview.createdToday} created today`}
          color="emerald"
        />
        <StatCard
          title="Pending Tasks"
          value={overview.pendingTasks}
          subtitle={`${overview.overdueTasks} overdue`}
          color="blue"
        />
        <StatCard
          title="Total Completed"
          value={overview.completedTasks}
          subtitle={`${overview.completionRate}% completion rate`}
          color="purple"
        />
        <StatCard
          title="Active Long-Term"
          value={overview.activeLongTermTasks}
          subtitle="Goals requiring sustained effort"
          color="indigo"
        />
        <StatCard
          title="Estimation Accuracy"
          value={`${Math.round(overview.estimatedVsActualRatio * 100) || 0}%`}
          subtitle="Estimated vs actual ratio"
          color="emerald"
        />
        <StatCard
          title="Avg Per Day"
          value={overview.avgCompletedPerDay}
          subtitle="Lifetime daily average"
          color="blue"
        />
        <StatCard
          title="In Trash"
          value={overview.trashCount}
          subtitle="Soft-deleted tasks"
          color="red"
        />
      </div>

      {sectionView === 'all' && (
        <div className="mb-8">
          <HeatmapChart data={heatmap} />
        </div>
      )}

      {/* Focus Today + Completion SloshGauge */}
      {focusToday && sectionView !== 'velocity' && (
        <section className="mb-8">
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SpotlightCard theme={palette.theme} spotlightColor="rgba(155, 123, 255, 0.24)" className="!rounded-3xl !p-5 flex items-center gap-4">
              <SloshGauge
                value={Math.min(100, Math.round(overview.completionRate))}
                interactive={false}
                showValue={true}
                liquidColor="#2dd4a0"
                glassColor={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}
                width={52}
                height={76}
                radius={14}
                ticks={0}
                unit="%"
                ariaLabel="Completion rate gauge"
              />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">Completion Rate</p>
                <p className="tnum mt-1 text-2xl font-semibold text-[var(--ink)]">
                  <CountUp to={overview.completionRate} decimals={0} suffix="%" duration={1.1} />
                </p>
              </div>
            </SpotlightCard>

            <SpotlightCard theme={palette.theme} spotlightColor="rgba(155, 123, 255, 0.24)" className="!rounded-3xl !p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                <span className="h-2 w-2 rounded-full bg-[var(--down)]" />
                Time Focused Today
              </div>
              <p className="tnum mt-3 text-3xl font-semibold text-[var(--ink)]">{formatFocusTime(focusToday.totalSeconds)}</p>
            </SpotlightCard>

            <SpotlightCard theme={palette.theme} spotlightColor="rgba(244, 63, 94, 0.24)" className="!rounded-3xl !p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                <span className="h-2 w-2 rounded-full bg-[var(--blocked)]" />
                Pomodoros Today
              </div>
              <p className="tnum mt-3 text-3xl font-semibold text-[var(--ink)]">
                <CountUp to={focusToday.totalPomodoros} duration={0.9} />
                <span className="ml-2 text-xs font-medium text-[var(--ink-3)]">sprints</span>
              </p>
            </SpotlightCard>

            <SpotlightCard theme={palette.theme} spotlightColor="rgba(79, 141, 255, 0.24)" className="!rounded-3xl !p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                <span className="h-2 w-2 rounded-full bg-[var(--to)]" />
                Focus Sessions
              </div>
              <p className="tnum mt-3 text-3xl font-semibold text-[var(--ink)]">
                <CountUp to={focusToday.totalSessions} duration={0.9} />
              </p>
            </SpotlightCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard
              title="Weekly Focus Time"
              subtitle="Minutes focused per day over the last 7 days"
              spotlight="rgba(155, 123, 255, 0.2)"
            >
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={focusWeekly.map((d) => ({
                      day: new Date(`${d.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
                      minutes: Math.round(d.totalSeconds / 60),
                      pomodoros: d.pomodoros,
                    }))}
                    margin={{ top: 0, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickFill }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickFill }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: unknown, name: unknown) => {
                        const n = name as string;
                        const val = v as number;
                        return [n === 'minutes' ? `${val}m` : val, n === 'minutes' ? 'Focus time' : 'Pomodoros'];
                      }}
                    />
                    <Bar dataKey="minutes" name="Focus time" fill="#9b7bff" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Top Focused Tasks"
              subtitle="Tasks with the most deep-focus time"
              spotlight="rgba(155, 123, 255, 0.2)"
            >
              {focusTaskItems.length === 0 ? (
                <div className="flex h-52 items-center justify-center text-sm text-[var(--ink-3)]">
                  No focus sessions logged yet
                </div>
              ) : (
                <AnimatedList
                  items={focusTaskItems}
                  theme={palette.theme}
                  frame={false}
                  animation="slide"
                  stagger={0.06}
                  showGradients={false}
                  enableArrowNavigation={false}
                  maxHeight={216}
                  width="100%"
                  accentColor="#9b7bff"
                />
              )}
            </ChartCard>
          </div>
        </section>
      )}

      {sectionView !== 'focus' && (
        <>
          <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Peak Performance Time"
          subtitle="Productivity distribution throughout the day"
          spotlight="rgba(255, 179, 71, 0.18)"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={timeOfDay}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis dataKey="bucket" tick={{ fill: tickFill, fontSize: 12 }} />
                <Radar name="Completed Tasks" dataKey="count" stroke="#ffb347" fill="#ffb347" fillOpacity={0.35} />
                <Tooltip contentStyle={tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Productivity Rhythm"
          subtitle="Which days of the week you finish the most"
          spotlight="rgba(155, 123, 255, 0.18)"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={dayOfWeek}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis dataKey="day" tick={{ fill: tickFill, fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                <Radar name="Completed Tasks" dataKey="completed" stroke="#9b7bff" fill="#9b7bff" fillOpacity={0.35} />
                <Tooltip contentStyle={tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="4-Week Velocity Trend"
          subtitle="Created vs completed momentum over the last month"
          spotlight="rgba(45, 212, 160, 0.18)"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2dd4a0" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2dd4a0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#737a8c" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#737a8c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickFill }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickFill }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#737a8c" fillOpacity={1} fill="url(#colorCreated)" strokeWidth={2} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#2dd4a0" fillOpacity={1} fill="url(#colorCompleted)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Weekly Activity"
          subtitle="Tasks created vs completed over the last 7 days"
          spotlight="rgba(79, 141, 255, 0.18)"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickFill }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickFill }} />
                <Tooltip cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)' }} contentStyle={tooltipStyle} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="created" name="Created" fill="#737a8c" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#2dd4a0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Velocity by Priority"
          subtitle="Average hours taken to complete tasks"
          className="lg:col-span-2"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {velocity.map((v) => {
              const dot = v.priority === 'high' ? '#f43f5e' : v.priority === 'medium' ? '#ffb347' : '#2dd4a0';
              return (
                <div
                  key={v.priority}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--panel-elevated)] p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]">
                      {v.priority}
                    </span>
                  </div>
                  <div className="tnum space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ink-3)]">Average</span>
                      <span className="font-mono font-semibold text-[var(--ink)]">
                        {v.avgHours !== null ? `${v.avgHours}h` : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ink-3)]">Fastest</span>
                      <span className="font-mono font-semibold text-[var(--ink)]">
                        {v.fastestHours !== null ? `${v.fastestHours}h` : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ink-3)]">Longest</span>
                      <span className="font-mono font-semibold text-[var(--ink)]">
                        {v.longestHours !== null ? `${v.longestHours}h` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>

        <ChartCard
          title="Priority Distribution"
          subtitle="All tasks by priority level"
          spotlight="rgba(244, 63, 94, 0.18)"
        >
          <div className="flex h-52 w-full items-center justify-center">
            {priority.every((p) => p.total === 0) ? (
              <div className="text-sm text-[var(--ink-3)]">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priority}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                    dataKey="total"
                    nameKey="priority"
                  >
                    {priority.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={PRIORITY_COLORS[entry.priority as keyof typeof PRIORITY_COLORS]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    verticalAlign="bottom"
                    height={32}
                    iconType="circle"
                    formatter={(value) => <span className="text-xs capitalize text-[var(--ink-2)]">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Focus vs. Drift"
          subtitle="Estimation accuracy (Estimated vs Actual minutes)"
          spotlight="rgba(79, 141, 255, 0.18)"
        >
          <div className="h-64 w-full">
            {focusDrift.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[var(--ink-3)]">
                Add estimated minutes &amp; focus sessions to compare drift
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={focusDrift} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="title" hide />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  <Bar name="Estimated" dataKey="estimated" fill="#4f8dff" radius={[6, 6, 0, 0]} />
                  <Bar name="Actual" dataKey="actual" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Tag Efficiency Leaderboard"
          subtitle="Average hours to complete tasks by tag"
          spotlight="rgba(155, 123, 255, 0.18)"
        >
          <div className="h-64 w-full">
            {tagEfficiency.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[var(--ink-3)]">
                Complete tagged tasks to rank tag efficiency
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={tagEfficiency} margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                  <YAxis dataKey="tag" type="category" axisLine={false} tickLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="avgHours" name="Avg Hours" fill="#9b7bff" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartCard>
      </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
