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
import RubberSegment from '../components/bits/RubberSegment';
import GlideSelect from '../components/bits/GlideSelect';
import type { Task } from '../types/task';

const ArchivePage = () => {
  const {
    tasks,
    loading,
    filter,
    setFilter,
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
    unarchiveTask,
  } = useTasks('archive');

  const palette = useBitPalette();
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  const taskCounts = {
    all: tasks.length,
    pending: tasks.filter((t) => t.status === 'pending').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
  };

  return (
    <div className="relative">
      <header className="mb-8">
        <BlurText
          text="Archive"
          animateBy="words"
          direction="top"
          delay={70}
          className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl"
        />
        <div className="mt-3 flex items-center gap-3">
          <span className="live-dot text-[var(--price)]" aria-hidden="true" />
          <ShinyText
            text={`${tasks.length} archived task${tasks.length === 1 ? '' : 's'} kept out of active view`}
            speed={3}
            color={palette.muted}
            shineColor={palette.ink}
            className="text-base font-medium"
          />
        </div>
      </header>

      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(251, 191, 36, 0.16)"
        intensity={0.6}
        className="mb-5 !rounded-2xl !p-3 !overflow-visible z-20"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <search className="flex flex-1 items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 focus-within:border-[var(--price)]">
            <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
            <input
              type="search"
              aria-label="Search archived tasks"
              className="w-full border-none bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
              placeholder="Search archive…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </search>

          <div className="flex flex-wrap items-center gap-2.5">
            <RubberSegment
              items={[
                { value: 'all', label: filter === 'all' ? `All (${taskCounts.all})` : 'All' },
                { value: 'pending', label: filter !== 'completed' ? `Pending (${taskCounts.pending})` : 'Pending' },
                { value: 'completed', label: filter !== 'pending' ? `Done (${taskCounts.completed})` : 'Done' },
              ]}
              value={filter}
              onChange={(v) => setFilter(v)}
              size="sm"
              trackColor={palette.track}
              thumbColor={palette.thumb}
              textColor={palette.muted}
              activeTextColor={palette.activeInk}
              aria-label="Filter archived tasks"
            />

            <GlideSelect
              options={[
                { value: '-createdAt', label: 'Newest' },
                { value: 'createdAt', label: 'Oldest' },
                { value: '-priority', label: 'Priority' },
              ]}
              value={sortBy}
              onChange={(v) => setSortBy(v)}
              surfaceColor={palette.surface}
              highlightColor={palette.highlight}
              textColor={palette.ink}
              accentColor="#fbbf24"
              size="sm"
              menuWidth={150}
              align="right"
              ariaLabel="Sort archived tasks"
            />
          </div>
        </div>
      </SpotlightCard>

      <TagFilterBar
        tags={allTags}
        activeTag={activeTag}
        onSelect={setActiveTag}
        accentColor="var(--price)"
        layoutId="archive-tag-pill"
      />

      <TaskList
        tasks={tasks}
        loading={loading}
        emptyVariant="yellow"
        emptyTitle="Archive is empty"
        emptyDescription="Tasks you archive to keep out of your active queue will rest safely here."
        onToggle={toggleTask}
        onDelete={removeTask}
        onUnarchive={unarchiveTask}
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

export default ArchivePage;
