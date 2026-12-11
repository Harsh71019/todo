import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Download01Icon,
  Logout01Icon,
  Moon02Icon,
  Sun02Icon,
  FireIcon,
} from '@hugeicons/core-free-icons';
import toast from 'react-hot-toast';
import Aurora from '../bits/Aurora';
import ClickSpark from '../bits/ClickSpark';
import GooeyNav from '../bits/GooeyNav';
import GradientText from '../bits/GradientText';
import CountUp from '../bits/CountUp';
import SquishSwitch from '../bits/SquishSwitch';
import Magnet from '../bits/Magnet';
import WarmTooltip, { WarmTooltipGroup } from '../bits/WarmTooltip';
import { SECTIONS, sectionFor } from './sections';
import { useTheme, useBitPalette } from '../../context/ThemeContext';
import { useTimer } from '../../context/TimerContext';
import FloatingTimer from '../FloatingTimer';
import * as taskApi from '../../services/taskApi';
import { logout } from '../../services/authApi';

export default function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const palette = useBitPalette();
  const { activeTask } = useTimer();

  const section = sectionFor(pathname);
  const index = SECTIONS.indexOf(section);
  const [pending, setPending] = useState<{ i: number; from: string } | null>(null);
  const activeIndex = pending && pending.from === pathname ? pending.i : index;

  const [streak, setStreak] = useState<number>(0);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchStreak = async () => {
      try {
        const stats = await taskApi.getStatsOverview();
        if (mounted) setStreak(stats.currentStreak);
      } catch {
        // Non-blocking streak indicator
      }
    };
    fetchStreak();
    const interval = setInterval(fetchStreak, 30 * 60 * 1000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const [active, archive, trash] = await Promise.all([
        taskApi.getTasks({ view: 'active' }),
        taskApi.getTasks({ view: 'archive' }),
        taskApi.getTasks({ view: 'trash' }),
      ]);
      const allTasks = [...active, ...archive, ...trash];
      const uniqueTasks = Array.from(new Map(allTasks.map((item) => [item._id, item])).values());
      const blob = new Blob([JSON.stringify(uniqueTasks, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taskflow-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Data exported successfully');
    } catch {
      toast.error('Failed to export data');
    } finally {
      setExporting(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <ClickSpark
      sparkColor={section.sparks}
      sparkCount={10}
      sparkRadius={22}
      shape="star"
      className="min-h-screen overflow-x-clip"
    >
      {/* Ambient WebGL Aurora header, recoloured per active route */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 -z-10 h-[72vh] ${isDark ? 'opacity-60' : 'opacity-40'}`}
        aria-hidden="true"
      >
        <Aurora
          key={`${section.href}-${isDark ? 'd' : 'l'}`}
          colorStops={section.aurora}
          amplitude={0.9}
          blend={0.6}
          speed={0.45}
          lightMode={!isDark}
        />
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'linear-gradient(to bottom, transparent 0%, rgba(6,7,11,0.45) 55%, #06070b 100%)'
              : 'linear-gradient(to bottom, transparent 0%, rgba(246,247,251,0.55) 55%, #f6f7fb 100%)',
          }}
        />
      </div>

      {/* Electron macOS drag strip */}
      <div
        className="h-3 w-full"
        style={{ WebkitAppRegion: 'drag' } as CSSProperties}
        aria-hidden="true"
      />

      <header className="mx-auto max-w-6xl px-4 pt-2 sm:px-6 lg:px-8">
        <div
          className="flex flex-wrap items-center justify-between gap-3"
          style={{ WebkitAppRegion: 'no-drag' } as CSSProperties}
        >
          <div className="flex items-center gap-3">
            <Magnet padding={36} magnetStrength={4.5} scale={1.03}>
              <button
                type="button"
                onClick={() => navigate('/tasks')}
                className="group flex items-center gap-2.5 rounded-xl px-1 py-0.5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--to)]"
              >
                <span
                  className="grid h-7 w-7 place-items-center rounded-lg border border-[var(--line)] bg-[var(--panel)] shadow-sm transition-transform duration-200 group-hover:scale-105"
                  aria-hidden="true"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <rect x="2" y="2" width="12" height="12" rx="3.5" stroke={section.accent} strokeWidth="1.7" />
                    <path d="M5.2 8.2L7.2 10.2L11 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <GradientText
                  colors={['#9fc2ff', '#5eead4', '#c4b5fd', '#9fc2ff']}
                  animationSpeed={6}
                  className="text-sm font-semibold tracking-[0.2em] uppercase"
                >
                  taskflow.log
                </GradientText>
              </button>
            </Magnet>

            {streak > 0 && (
              <WarmTooltip
                content="View streak & analytics"
                surfaceColor={palette.tooltipBg}
                inkColor={palette.tooltipInk}
              >
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="tnum inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] backdrop-blur-md transition hover:border-amber-400/50"
                >
                  <HugeiconsIcon icon={FireIcon} size={13} strokeWidth={2} className="text-amber-500 dark:text-amber-400" />
                  <CountUp to={streak} duration={0.8} />
                  <span className="hidden sm:inline text-[11px] font-normal text-[var(--ink-3)]">day streak</span>
                </button>
              </WarmTooltip>
            )}
          </div>

          <WarmTooltipGroup delay={260}>
            <div className="flex items-center gap-2.5">
              {activeTask && <FloatingTimer />}

              <WarmTooltip
                content={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                surfaceColor={palette.tooltipBg}
                inkColor={palette.tooltipInk}
              >
                <div className="flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)] px-2 py-1 backdrop-blur-md">
                  <HugeiconsIcon
                    icon={isDark ? Moon02Icon : Sun02Icon}
                    size={13}
                    strokeWidth={1.9}
                    className="text-[var(--ink-3)]"
                  />
                  <SquishSwitch
                    checked={isDark}
                    onChange={toggleTheme}
                    ariaLabel="Toggle dark mode"
                    width={42}
                    height={22}
                    trackColor="#cbd5e1"
                    trackOnColor="#3b82f6"
                    thumbColor="#ffffff"
                    thumbOnColor="#ffffff"
                  />
                </div>
              </WarmTooltip>

              <WarmTooltip
                content="Export JSON backup"
                surfaceColor={palette.tooltipBg}
                inkColor={palette.tooltipInk}
              >
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  aria-label="Export JSON backup"
                  className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel)] text-[var(--ink-2)] backdrop-blur-md transition hover:border-[var(--line-strong)] hover:text-[var(--ink)] disabled:opacity-50"
                >
                  <HugeiconsIcon icon={Download01Icon} size={16} strokeWidth={1.8} />
                </button>
              </WarmTooltip>

              <WarmTooltip
                content="Sign out"
                surfaceColor={palette.tooltipBg}
                inkColor={palette.tooltipInk}
              >
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel)] text-[var(--ink-2)] backdrop-blur-md transition hover:border-rose-500/40 hover:text-rose-400"
                >
                  <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.8} />
                </button>
              </WarmTooltip>
            </div>
          </WarmTooltipGroup>
        </div>

        <nav aria-label="Sections" className="mt-4 flex justify-center sm:justify-start overflow-x-auto hide-scrollbar pb-1">
          <GooeyNav
            items={SECTIONS.map((s) => ({
              label: s.label,
              icon: <HugeiconsIcon icon={s.icon} size={15} strokeWidth={1.8} />,
            }))}
            activeIndex={activeIndex}
            onChange={(i) => {
              setPending({ i, from: pathname });
              setTimeout(() => navigate(SECTIONS[i].href), 220);
            }}
            theme={palette.theme}
            size="sm"
            colors={section.sparks}
          />
        </nav>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div key={pathname} className="page-enter">
          {children}
        </div>
      </main>
    </ClickSpark>
  );
}
