import { useState, useEffect, useId } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Search01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  GridViewIcon,
  Menu01Icon,
  Target02Icon,
} from '@hugeicons/core-free-icons';
import { useTasks } from '../hooks/useTasks';
import { useTags } from '../hooks/useTags';
import { useTimer } from '../context/TimerContext';
import { useBitPalette, useTheme } from '../context/ThemeContext';
import TaskForm from '../components/TaskForm';
import TaskList from '../components/TaskList';
import { type TaskViewMode } from '../components/TaskCard';
import TaskDetailModal from '../components/TaskDetailModal';
import BitDialog from '../components/ui/BitDialog';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import DecryptedText from '../components/bits/DecryptedText';
import SpotlightCard from '../components/bits/SpotlightCard';
import AnimatedList, { type AnimatedListEntry } from '../components/bits/AnimatedList';
import RubberSegment from '../components/bits/RubberSegment';
import GlideSelect from '../components/bits/GlideSelect';
import FuseButton from '../components/bits/FuseButton';
import CountUp from '../components/bits/CountUp';
import type { Task, CreateTaskPayload } from '../types/task';

function greetingForHour(hour: number) {
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const TasksPage = () => {
  const {
    tasks,
    loading,
    error,
    filter,
    setFilter,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    activeTag,
    setActiveTag,
    activePriority,
    setActivePriority,
    allTags,
    addTask,
    duplicateTask,
    toggleTask,
    removeTask,
    toggleSubtask,
    editTask,
    archiveTask,
  } = useTasks();

  const { tags: availableTags } = useTags();
  const { focusTask, setFocusTask, startTimer } = useTimer();
  const { isDark } = useTheme();
  const palette = useBitPalette();

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewMode, setViewMode] = useState<TaskViewMode>(() => {
    const stored = localStorage.getItem('tf-task-view');
    return stored === 'swipe' ? 'swipe' : 'bento';
  });
  const editDialogTitleId = useId();

  useEffect(() => {
    localStorage.setItem('tf-task-view', viewMode);
  }, [viewMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        document.activeElement instanceof HTMLSelectElement
      ) {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        } else {
          return;
        }
      }

      if (document.querySelector('dialog[open]')) return;

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        const input = document.getElementById('task-title-input');
        input?.focus();
      }
      if (e.key === 'Escape') {
        setEditingTask(null);
        setFocusTask(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setFocusTask]);

  const handleCompleteAll = async () => {
    const pendingVisible = tasks.filter((t) => t.status === 'pending');
    if (pendingVisible.length === 0) return;
    await Promise.all(pendingVisible.map((t) => toggleTask(t._id)));
  };

  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const taskCounts = {
    all: tasks.length,
    pending: pendingTasks.length,
    completed: tasks.filter((t) => t.status === 'completed').length,
  };

  const now = new Date();
  const timeText = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const dateText = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  const statusLine =
    taskCounts.pending > 0
      ? `${taskCounts.pending} task${taskCounts.pending === 1 ? '' : 's'} in focus queue · ${taskCounts.completed} done`
      : `All clear · ${taskCounts.completed} completed`;

  const priorityDot = (p: Task['priority']) =>
    p === 'high' ? '#f43f5e' : p === 'medium' ? '#ffb347' : '#2dd4a0';

  const upNextItems: AnimatedListEntry[] = pendingTasks.slice(0, 5).map((t) => ({
    id: t._id,
    icon: (
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: priorityDot(t.priority), boxShadow: `0 0 10px ${priorityDot(t.priority)}` }}
      />
    ),
    title: t.title,
    description: t.tags?.length ? t.tags.map((tag) => `#${tag}`).join(' ') : `${t.priority} priority`,
    meta: t.estimatedMinutes ? `${t.estimatedMinutes}m` : <HugeiconsIcon icon={Target02Icon} size={14} strokeWidth={2} />,
  }));

  return (
    <div className="relative">
      {/* 2-column Hero matching commute-tracker/Hero.tsx */}
      <section className="mb-10 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-end">
        <div className="min-w-0">
          <BlurText
            text={greetingForHour(now.getHours())}
            animateBy="words"
            direction="top"
            delay={80}
            className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-6xl"
          />

          <div className="mt-4 flex items-center gap-3">
            <span className="live-dot shrink-0 text-[var(--to)]" aria-hidden="true" />
            <ShinyText
              text={statusLine}
              speed={3}
              color={palette.muted}
              shineColor={palette.ink}
              className="text-lg font-medium sm:text-xl"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs text-[var(--ink-3)]">
            <span className="tnum inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1 backdrop-blur-md">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--to)]" />
              <strong className="font-mono text-[var(--ink)]">
                <CountUp to={taskCounts.pending} duration={0.8} />
              </strong>{' '}
              pending
            </span>
            <span className="tnum inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1 backdrop-blur-md">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--office)]" />
              <strong className="font-mono text-[var(--ink)]">
                <CountUp to={taskCounts.completed} duration={0.8} />
              </strong>{' '}
              done
            </span>
            <span className="tnum inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1 font-mono backdrop-blur-md">
              <span>{dateText}</span>
              <span>·</span>
              <DecryptedText text={timeText} animateOn="view" speed={45} maxIterations={10} characters="0123456789:APM " className="text-[var(--ink-2)]" />
            </span>
          </div>
        </div>

        <div className="min-w-0 w-full">
          <div className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-[var(--ink-3)]">
            Up Next · Click to Focus
          </div>
          {upNextItems.length > 0 ? (
            <AnimatedList
              items={upNextItems}
              theme={palette.theme}
              animation="slide"
              stagger={0.07}
              showGradients={false}
              displayScrollbar={false}
              enableArrowNavigation={false}
              maxHeight={220}
              width="100%"
              className="w-full"
              accentColor="#4f8dff"
              onItemSelect={(_, index) => {
                const target = pendingTasks[index];
                if (target) {
                  startTimer(target);
                  setFocusTask(target);
                }
              }}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-6 text-sm text-[var(--ink-3)]">
              Queue empty — add a task below to start focusing.
            </div>
          )}
        </div>
      </section>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400">
          <p className="font-semibold">Failed to load tasks</p>
          <p className="mt-1 opacity-90">{error}</p>
        </div>
      )}

      <TaskForm onSubmit={(p) => addTask(p as CreateTaskPayload)} availableTags={availableTags} />

      {/* Filter, View Switcher & Search Toolbar */}
      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(79, 141, 255, 0.16)"
        intensity={0.6}
        className="mb-5 !rounded-2xl !p-3 !overflow-visible z-20"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <search className="flex flex-1 items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 focus-within:border-[var(--to)]">
            <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
            <input
              type="search"
              aria-label="Search tasks"
              className="w-full min-w-[140px] border-none bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
              placeholder="Search tasks…"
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
              aria-label="Filter tasks by status"
            />

            <RubberSegment
              items={[
                { value: 'bento', label: 'Bento', icon: <HugeiconsIcon icon={GridViewIcon} size={13} strokeWidth={2} /> },
                { value: 'swipe', label: 'Swipe', icon: <HugeiconsIcon icon={Menu01Icon} size={13} strokeWidth={2} /> },
              ]}
              value={viewMode}
              onChange={(v) => setViewMode(v as TaskViewMode)}
              size="sm"
              trackColor={palette.track}
              thumbColor={palette.thumb}
              textColor={palette.muted}
              activeTextColor={palette.activeInk}
              aria-label="Switch task view layout"
            />

            <GlideSelect
              options={[
                { value: 'all', label: 'Any Priority' },
                { value: 'high', label: 'High Priority' },
                { value: 'medium', label: 'Medium Priority' },
                { value: 'low', label: 'Low Priority' },
              ]}
              value={activePriority}
              onChange={(v) => setActivePriority(v)}
              surfaceColor={palette.surface}
              highlightColor={palette.highlight}
              textColor={palette.ink}
              accentColor="#4f8dff"
              size="sm"
              menuWidth={160}
              ariaLabel="Filter by priority"
            />

            <GlideSelect
              options={[
                { value: '-createdAt', label: 'Newest' },
                { value: 'createdAt', label: 'Oldest' },
                { value: '-priority', label: 'Priority' },
                { value: 'dueDate', label: 'Due Date' },
              ]}
              value={sortBy}
              onChange={(v) => setSortBy(v)}
              surfaceColor={palette.surface}
              highlightColor={palette.highlight}
              textColor={palette.ink}
              accentColor="#4f8dff"
              size="sm"
              menuWidth={150}
              align="right"
              ariaLabel="Sort tasks"
            />

            {taskCounts.pending > 0 && (
              <FuseButton
                label="Complete All"
                undoLabel="Cancel"
                doneLabel="Done"
                icon={<HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={2} />}
                size="sm"
                radius={10}
                undoWindow={2200}
                commitOn="fuseEnd"
                color={isDark ? '#6ee7b7' : '#065f46'}
                background={isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.12)'}
                fuseColor="#2dd4a0"
                onCommit={() => {
                  void handleCompleteAll();
                }}
              />
            )}
          </div>
        </div>
      </SpotlightCard>

      {/* Tag filter chips */}
      {allTags.length > 0 && (
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
            Tags
          </span>
          <button
            type="button"
            onClick={() => setActiveTag('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
              activeTag === 'all'
                ? 'border-[var(--to)] bg-blue-500/15 text-[var(--to)]'
                : 'border-[var(--line)] bg-[var(--panel)] text-[var(--ink-3)] hover:text-[var(--ink)]'
            }`}
          >
            All
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                activeTag === tag
                  ? 'border-[var(--to)] bg-blue-500/15 text-[var(--to)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--ink-3)] hover:text-[var(--ink)]'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <TaskList
        tasks={tasks}
        loading={loading}
        viewMode={viewMode}
        onToggle={toggleTask}
        onDelete={removeTask}
        onArchive={archiveTask}
        onDuplicate={duplicateTask}
        onEdit={(task) => setEditingTask(task)}
        onToggleSubtask={toggleSubtask}
        onFocusStart={(task) => {
          startTimer(task);
          setFocusTask(task);
        }}
      />

      <BitDialog
        open={!!editingTask}
        onClose={() => setEditingTask(null)}
        ariaLabelledBy={editDialogTitleId}
        maxWidthClass="max-w-2xl"
      >
        {editingTask && (
          <div className="flex max-h-[90vh] flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
              <h1 id={editDialogTitleId} className="text-base font-semibold text-[var(--ink)]">
                Edit Task
              </h1>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                aria-label="Close edit task dialog"
                className="grid h-8 w-8 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-3)] hover:text-[var(--ink)]"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
              </button>
            </div>
            <div className="overflow-y-auto p-6 custom-scrollbar">
              <TaskForm
                key={editingTask._id}
                initialData={editingTask}
                onSubmit={async (payload) => {
                  await editTask(editingTask._id, payload);
                  setEditingTask(null);
                }}
                onCancel={() => setEditingTask(null)}
                availableTags={availableTags}
              />
            </div>
          </div>
        )}
      </BitDialog>

      {focusTask && (
        <TaskDetailModal
          task={tasks.find((t) => t._id === focusTask._id) ?? focusTask}
          onClose={() => setFocusTask(null)}
          onToggle={toggleTask}
          onToggleSubtask={toggleSubtask}
          onDelete={removeTask}
          onArchive={archiveTask}
          onEdit={(task) => {
            setEditingTask(task);
            setFocusTask(null);
          }}
        />
      )}
    </div>
  );
};

export default TasksPage;
