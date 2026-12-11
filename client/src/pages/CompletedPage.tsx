import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { useTasks } from '../hooks/useTasks';
import { useBitPalette } from '../context/ThemeContext';
import TaskList from '../components/TaskList';
import TaskDetailModal from '../components/TaskDetailModal';
import TagFilterBar from '../components/ui/TagFilterBar';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import SpotlightCard from '../components/bits/SpotlightCard';
import GlareHover from '../components/bits/GlareHover';
import CountUp from '../components/bits/CountUp';
import GlideSelect from '../components/bits/GlideSelect';
import type { Task } from '../types/task';

const CompletedPage = () => {
  const {
    tasks,
    loading,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    activeTag,
    setActiveTag,
    allTags,
    toggleTask,
    removeTask,
    toggleSubtask,
    archiveTask,
  } = useTasks('completed');

  const palette = useBitPalette();
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  const totalFocusMinutes = Math.round(
    tasks.reduce((acc, t) => acc + (t.totalFocusSeconds || 0), 0) / 60,
  );
  const totalPomodoros = tasks.reduce((acc, t) => acc + (t.completedPomodoros || 0), 0);

  return (
    <div className="relative">
      <header className="mb-8">
        <BlurText
          text="Completed"
          animateBy="words"
          direction="top"
          delay={70}
          className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl"
        />
        <div className="mt-3 flex items-center gap-3">
          <span className="live-dot text-[var(--office)]" aria-hidden="true" />
          <ShinyText
            text={`${tasks.length} finished task${tasks.length === 1 ? '' : 's'} in your log`}
            speed={3}
            color={palette.muted}
            shineColor={palette.ink}
            className="text-base font-medium"
          />
        </div>
      </header>

      {tasks.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <GlareHover
            width="100%"
            height="auto"
            borderRadius="24px"
            glareColor="#2dd4a0"
            glareOpacity={0.2}
            className="!block !border-0"
          >
            <SpotlightCard theme={palette.theme} spotlightColor="rgba(45, 212, 160, 0.24)" className="w-full !rounded-3xl !p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                <span className="h-2 w-2 rounded-full bg-[var(--office)]" />
                Shipped Tasks
              </div>
              <div className="tnum mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
                <CountUp to={tasks.length} duration={0.9} />
              </div>
            </SpotlightCard>
          </GlareHover>

          <SpotlightCard theme={palette.theme} spotlightColor="rgba(79, 141, 255, 0.22)" className="!rounded-3xl !p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              <span className="h-2 w-2 rounded-full bg-[var(--to)]" />
              Focus Invested
            </div>
            <div className="tnum mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              <CountUp to={totalFocusMinutes} suffix="m" duration={1} />
            </div>
          </SpotlightCard>

          <SpotlightCard theme={palette.theme} spotlightColor="rgba(155, 123, 255, 0.22)" className="!rounded-3xl !p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              <span className="h-2 w-2 rounded-full bg-[var(--down)]" />
              Pomodoros Earned
            </div>
            <div className="tnum mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              <CountUp to={totalPomodoros} duration={0.9} />
            </div>
          </SpotlightCard>
        </div>
      )}

      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(45, 212, 160, 0.16)"
        intensity={0.6}
        className="mb-5 !rounded-2xl !p-3 !overflow-visible z-20"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <search className="flex flex-1 items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 focus-within:border-[var(--office)]">
            <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
            <input
              type="search"
              aria-label="Search completed tasks"
              className="w-full border-none bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
              placeholder="Search completed tasks…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </search>

          <GlideSelect
            options={[
              { value: '-completedAt', label: 'Recently Completed' },
              { value: '-createdAt', label: 'Newest' },
              { value: 'createdAt', label: 'Oldest' },
              { value: '-priority', label: 'Priority' },
            ]}
            value={sortBy}
            onChange={(v) => setSortBy(v)}
            surfaceColor={palette.surface}
            highlightColor={palette.highlight}
            textColor={palette.ink}
            accentColor="#2dd4a0"
            size="sm"
            menuWidth={185}
            align="right"
            ariaLabel="Sort completed tasks"
          />
        </div>
      </SpotlightCard>

      <TagFilterBar
        tags={allTags}
        activeTag={activeTag}
        onSelect={setActiveTag}
        accentColor="var(--office)"
        layoutId="completed-tag-pill"
      />

      <TaskList
        tasks={tasks}
        loading={loading}
        emptyVariant="default"
        emptyTitle="No completed tasks yet"
        emptyDescription="Finish your first task or focus sprint and your completed log will appear here."
        onToggle={toggleTask}
        onDelete={removeTask}
        onArchive={archiveTask}
        onToggleSubtask={toggleSubtask}
        onFocusStart={(task) => setFocusTask(task)}
      />

      {focusTask && (
        <TaskDetailModal
          task={tasks.find((t) => t._id === focusTask._id) ?? focusTask}
          onClose={() => setFocusTask(null)}
          onToggle={toggleTask}
          onToggleSubtask={toggleSubtask}
          onDelete={removeTask}
        />
      )}
    </div>
  );
};

export default CompletedPage;
