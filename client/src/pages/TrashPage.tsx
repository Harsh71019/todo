import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Search01Icon } from '@hugeicons/core-free-icons';
import { useTasks } from '../hooks/useTasks';
import { useBitPalette } from '../context/ThemeContext';
import TaskList from '../components/TaskList';
import TaskDetailModal from '../components/TaskDetailModal';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import SpotlightCard from '../components/bits/SpotlightCard';
import type { Task } from '../types/task';

const TrashPage = () => {
  const {
    tasks,
    loading,
    searchQuery,
    setSearchQuery,
    restoreTask,
    permanentlyDeleteTask,
    toggleTask,
    toggleSubtask,
  } = useTasks('trash');

  const palette = useBitPalette();
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  return (
    <div className="relative">
      <header className="mb-8">
        <BlurText
          text="Trash"
          animateBy="words"
          direction="top"
          delay={70}
          className="text-4xl font-semibold tracking-tight text-rose-400 sm:text-5xl"
        />
        <div className="mt-3 flex items-center gap-3">
          <span className="live-dot text-[var(--blocked)]" aria-hidden="true" />
          <ShinyText
            text="Deleted tasks stay here until you hold to purge forever"
            speed={3}
            color={palette.muted}
            shineColor="#fb7185"
            className="text-base font-medium"
          />
        </div>
      </header>

      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(244, 63, 94, 0.2)"
        intensity={0.6}
        className="mb-6 !rounded-2xl !p-3"
      >
        <search className="flex items-center gap-2.5 rounded-xl border border-rose-500/25 bg-[var(--panel-elevated)] px-3 py-2 focus-within:border-rose-400">
          <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} className="shrink-0 text-rose-400" />
          <input
            type="search"
            aria-label="Search trash"
            className="w-full border-none bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
            placeholder="Search deleted tasks…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </search>
      </SpotlightCard>

      <TaskList
        tasks={tasks}
        loading={loading}
        onToggle={toggleTask}
        onDelete={() => {}}
        onRestore={restoreTask}
        onPermanentDelete={permanentlyDeleteTask}
        onToggleSubtask={toggleSubtask}
        onFocusStart={(task) => setFocusTask(task)}
      />

      {focusTask && (
        <TaskDetailModal
          task={tasks.find((t) => t._id === focusTask._id) ?? focusTask}
          onClose={() => setFocusTask(null)}
          onToggle={toggleTask}
          onToggleSubtask={toggleSubtask}
          onDelete={permanentlyDeleteTask}
        />
      )}
    </div>
  );
};

export default TrashPage;
