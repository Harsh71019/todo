import type { Task } from '../types/task';
import TaskCard, { type TaskViewMode } from './TaskCard';
import SpotlightCard from './bits/SpotlightCard';
import BlurText from './bits/BlurText';
import { WarmTooltipGroup } from './bits/WarmTooltip';
import { useBitPalette } from '../context/ThemeContext';

interface TaskListProps {
  tasks: Task[];
  loading: boolean;
  viewMode?: TaskViewMode;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit?: (task: Task) => void;
  onDuplicate?: (task: Task) => void;
  onToggleSubtask?: (taskId: string, subtaskIndex: number) => void;
  onFocusStart?: (task: Task) => void;
  onRestore?: (id: string) => void;
  onPermanentDelete?: (id: string) => void;
  onArchive?: (id: string) => void;
  onUnarchive?: (id: string) => void;
}

const TaskListSkeleton = () => {
  const palette = useBitPalette();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <SpotlightCard key={i} theme={palette.theme} className="aspect-square !rounded-3xl !p-5">
          <div className="flex h-full flex-col justify-between">
            <div className="h-4 w-20 rounded-full bg-[var(--panel-elevated)] animate-pulse" />
            <div className="space-y-2">
              <div className="h-5 w-4/5 rounded bg-[var(--panel-elevated)] animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-[var(--panel-elevated)] animate-pulse" />
            </div>
            <div className="h-4 w-full rounded bg-[var(--panel-elevated)] animate-pulse" />
          </div>
        </SpotlightCard>
      ))}
    </div>
  );
};

const TaskList = ({
  tasks,
  loading,
  viewMode = 'bento',
  onToggle,
  onDelete,
  onEdit,
  onDuplicate,
  onToggleSubtask,
  onFocusStart,
  onRestore,
  onPermanentDelete,
  onArchive,
  onUnarchive,
}: TaskListProps) => {
  const palette = useBitPalette();

  if (loading) {
    return <TaskListSkeleton />;
  }

  if (tasks.length === 0) {
    return (
      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(79, 141, 255, 0.16)"
        intensity={0.7}
        className="mt-6 flex flex-col items-center justify-center !rounded-3xl !px-6 !py-16 text-center"
      >
        <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--to)]">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
            <path d="M8 12l3 3 5-6" />
          </svg>
        </div>
        <BlurText
          text="A blank canvas awaits"
          animateBy="words"
          direction="top"
          delay={60}
          className="justify-center text-xl font-semibold tracking-tight text-[var(--ink)]"
        />
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--ink-3)]">
          You&apos;re completely caught up. Add a new task above or adjust your filters to inspect other groups.
        </p>
      </SpotlightCard>
    );
  }

  const groupTasks = () => {
    const groups: { label: string; tasks: Task[]; accent: string }[] = [
      { label: 'Overdue', tasks: [], accent: '#f43f5e' },
      { label: 'Today', tasks: [], accent: '#4f8dff' },
      { label: 'Tomorrow', tasks: [], accent: '#ffb347' },
      { label: 'Upcoming', tasks: [], accent: '#9b7bff' },
      { label: 'No Date', tasks: [], accent: '#737a8c' },
      { label: 'Completed Today', tasks: [], accent: '#2dd4a0' },
    ];

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    tasks.forEach((t) => {
      if (t.status === 'completed' && t.completedAt) {
        const compDate = new Date(t.completedAt);
        compDate.setHours(0, 0, 0, 0);
        if (compDate.getTime() === today.getTime()) {
          groups[5].tasks.push(t);
          return;
        }
      }

      if (!t.dueDate) {
        groups[4].tasks.push(t);
        return;
      }

      const d = new Date(t.dueDate);
      d.setHours(0, 0, 0, 0);

      if (d.getTime() < today.getTime()) {
        if (t.status === 'pending') {
          groups[0].tasks.push(t);
        } else {
          groups[4].tasks.push(t);
        }
      } else if (d.getTime() === today.getTime()) {
        groups[1].tasks.push(t);
      } else if (d.getTime() === tomorrow.getTime()) {
        groups[2].tasks.push(t);
      } else {
        groups[3].tasks.push(t);
      }
    });

    return groups.filter((g) => g.tasks.length > 0);
  };

  const grouped = groupTasks();

  return (
    <WarmTooltipGroup delay={250}>
      <div className="flex flex-col gap-8">
        {grouped.map((group) => (
          <section key={group.label}>
            <div className="mb-3.5 flex items-center gap-2.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: group.accent }} />
              <h2 className="text-xs font-semibold tracking-wide text-[var(--ink-2)]">
                {group.label}
              </h2>
              <div className="h-px flex-1 bg-[var(--line)]" />
              <span className="tnum font-mono text-xs text-[var(--ink-3)]">{group.tasks.length}</span>
            </div>

            <div
              className={
                viewMode === 'bento'
                  ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
                  : 'flex flex-col gap-2.5'
              }
            >
              {group.tasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  viewMode={viewMode}
                  onToggle={onToggle}
                  onDelete={onDelete}
                  onEdit={onEdit}
                  onDuplicate={onDuplicate}
                  onToggleSubtask={onToggleSubtask}
                  onFocusStart={onFocusStart}
                  onRestore={onRestore}
                  onPermanentDelete={onPermanentDelete}
                  onArchive={onArchive}
                  onUnarchive={onUnarchive}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </WarmTooltipGroup>
  );
};

export default TaskList;
