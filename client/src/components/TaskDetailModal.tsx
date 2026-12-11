import { useEffect, useId, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { format } from 'date-fns';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Archive02Icon,
  Calendar03Icon,
  Cancel01Icon,
  Clock01Icon,
  Coffee01Icon,
  Delete02Icon,
  Edit02Icon,
  PauseIcon,
  PlayIcon,
  RotateLeft01Icon,
  Target02Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';
import type { Task } from '../types/task';
import type { FocusSession } from '../types/focusSession';
import { useTimer } from '../context/TimerContext';
import { useBitPalette, useTheme } from '../context/ThemeContext';
import { getSessionsByTask } from '../services/focusApi';
import BitDialog from './ui/BitDialog';
import SpotlightCard from './bits/SpotlightCard';
import StatusMark from './bits/StatusMark';
import SpringCheck from './bits/SpringCheck';
import AnimatedList, { type AnimatedListEntry } from './bits/AnimatedList';
import SpecularButton from './bits/SpecularButton';
import HoldButton from './bits/HoldButton';
import WarmTooltip from './bits/WarmTooltip';
import Counter from './bits/Counter';
import SloshGauge from './bits/SloshGauge';

interface TaskDetailModalProps {
  task: Task;
  onClose: () => void;
  onToggle: (id: string) => void;
  onToggleSubtask?: (taskId: string, subtaskIndex: number) => void;
  onDelete: (id: string) => void;
  onArchive?: (id: string) => void;
  onEdit?: (task: Task) => void;
}

const POMODORO = 25 * 60;
const SHORT_BREAK = 5 * 60;
const LONG_BREAK = 15 * 60;

const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
};

const formatDateLabel = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return format(date, sameYear ? 'MMM d' : 'MMM d, yyyy');
};

const formatSessionDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return `${format(d, 'MMM d')} · ${format(d, 'h:mm a')}`;
};

const TaskDetailModal = ({
  task,
  onClose,
  onToggle,
  onToggleSubtask,
  onDelete,
  onArchive,
  onEdit,
}: TaskDetailModalProps) => {
  const titleId = useId();
  const { isDark } = useTheme();
  const palette = useBitPalette();
  const {
    activeTask,
    timeLeft,
    isActive,
    phase,
    pomodoroCount,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    completeTimer,
    skipBreak,
  } = useTimer();

  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [optimistic, setOptimistic] = useState<{
    taskId: string;
    completed?: boolean;
    subtasks?: Task['subtasks'];
  } | null>(null);
  const initializedTaskIdRef = useRef<string | null>(null);

  const activeOverride = optimistic?.taskId === task._id ? optimistic : null;
  const localCompleted =
    activeOverride?.completed !== undefined
      ? activeOverride.completed
      : task.status === 'completed';
  const localSubtasks = activeOverride?.subtasks ?? task.subtasks ?? [];

  useEffect(() => {
    if (initializedTaskIdRef.current !== task._id) {
      initializedTaskIdRef.current = task._id;
      startTimer(task);
    }
  }, [task, startTimer]);

  useEffect(() => {
    let cancelled = false;
    getSessionsByTask(task._id)
      .then((data) => {
        if (!cancelled) setSessions(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [task._id]);

  const isDeleted = Boolean(task.isDeleted);
  const isArchived = Boolean(task.isArchived);
  const isThisTask = activeTask?._id === task._id;
  const isTimerRunning = isThisTask && isActive;

  const isOverdue = (() => {
    if (!task.dueDate || localCompleted || isDeleted) return false;
    const endOfDueDay = new Date(task.dueDate);
    endOfDueDay.setHours(23, 59, 59, 999);
    return endOfDueDay < new Date();
  })();

  const priorityMeta = {
    high: { hex: '#f43f5e', label: 'High', textClass: 'text-rose-400' },
    medium: { hex: '#ffb347', label: 'Medium', textClass: 'text-amber-400' },
    low: { hex: '#2dd4a0', label: 'Low', textClass: 'text-emerald-400' },
  }[task.priority];

  const activePhase = isThisTask ? phase : 'idle';
  const phaseInfo =
    activePhase === 'short-break'
      ? { label: 'Short Break', duration: SHORT_BREAK, accent: '#2dd4a0', textClass: 'text-emerald-400' }
      : activePhase === 'long-break'
        ? { label: 'Long Break', duration: LONG_BREAK, accent: '#9b7bff', textClass: 'text-violet-400' }
        : { label: 'Focus Session', duration: POMODORO, accent: '#4f8dff', textClass: 'text-blue-400' };

  const isBreak = activePhase === 'short-break' || activePhase === 'long-break';
  const displayTimeLeft = isThisTask ? timeLeft : POMODORO;
  const mins = Math.floor(displayTimeLeft / 60);
  const secs = displayTimeLeft % 60;
  const progress = Math.min(
    100,
    Math.max(0, Math.round(((phaseInfo.duration - displayTimeLeft) / phaseInfo.duration) * 100))
  );
  const hasElapsed = displayTimeLeft < phaseInfo.duration;

  const currentCycleCount = pomodoroCount % 4 === 0 && pomodoroCount > 0 ? 4 : pomodoroCount % 4;
  const completedSubtasksCount = localSubtasks.filter((s) => s.isCompleted).length;
  const totalSubtasksCount = localSubtasks.length;
  const subtaskProgress = totalSubtasksCount > 0 ? (completedSubtasksCount / totalSubtasksCount) * 100 : 0;

  const totalSessionSeconds = sessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const displayFocusSeconds = Math.max(task.totalFocusSeconds || 0, totalSessionSeconds);
  const sessionPomodoros = Math.max(
    task.completedPomodoros || 0,
    sessions.filter((s) => s.isPomodoro).length
  );

  const statusMarkValue = isDeleted
    ? 'cancelled'
    : isTimerRunning
      ? 'running'
      : localCompleted
        ? 'done'
        : 'pending';

  const historyItems: AnimatedListEntry[] = sessions.map((s) => ({
    id: s._id,
    icon: (
      <span
        className={`grid h-7 w-7 place-items-center rounded-lg ${
          s.isPomodoro ? 'bg-blue-500/12 text-blue-400' : 'bg-[var(--panel-elevated)] text-[var(--ink-3)]'
        }`}
      >
        <HugeiconsIcon icon={s.isPomodoro ? Target02Icon : Clock01Icon} size={14} strokeWidth={1.9} />
      </span>
    ),
    title: formatDuration(s.durationSeconds),
    description: formatSessionDate(s.startedAt),
    meta: (
      <span
        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
          s.status === 'completed'
            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
            : 'bg-[var(--chip-bg)] text-[var(--ink-3)]'
        }`}
      >
        {s.status}
      </span>
    ),
  }));

  const handleToggleComplete = () => {
    if (isDeleted) return;
    setOptimistic((prev) => ({
      ...(prev?.taskId === task._id ? prev : { taskId: task._id }),
      completed: !localCompleted,
    }));
    onToggle(task._id);
  };

  const handleSubtaskToggle = (idx: number) => {
    if (isDeleted || !onToggleSubtask) return;
    const nextSubtasks = localSubtasks.map((item, i) =>
      i === idx ? { ...item, isCompleted: !item.isCompleted } : item
    );
    setOptimistic((prev) => ({
      ...(prev?.taskId === task._id ? prev : { taskId: task._id }),
      subtasks: nextSubtasks,
    }));
    onToggleSubtask(task._id, idx);
  };

  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const focusCockpitInner = (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={
        isTimerRunning
          ? `color-mix(in oklab, ${phaseInfo.accent} 28%, transparent)`
          : 'rgba(79, 141, 255, 0.14)'
      }
      intensity={isTimerRunning ? 0.65 : 0.45}
      spotlightSize={280}
      className={`!rounded-2xl !p-6 flex flex-col items-center text-center ${
        isTimerRunning ? '!border-blue-500/40' : ''
      }`}
    >
      {/* Cockpit phase header */}
      <div className="mb-5 flex w-full items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: phaseInfo.accent }}
            aria-hidden="true"
          />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
            {phaseInfo.label}
          </span>
        </div>

        {/* Minimal 4-step Pomodoro cycle bars */}
        <div
          className="flex items-center gap-1"
          title={`Pomodoro cycle ${currentCycleCount} of 4`}
          aria-label={`Pomodoro cycle ${currentCycleCount} of 4`}
        >
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className={`h-1.5 w-3.5 rounded-full ${
                step <= currentCycleCount
                  ? 'bg-[var(--to)]'
                  : isDark
                    ? 'bg-white/10'
                    : 'bg-slate-900/12'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Centered Rolling Counter Countdown + SloshGauge */}
      <div className="my-2 flex w-full flex-col items-center">
        <div className="flex items-center justify-center gap-4">
          <SloshGauge
            value={progress}
            interactive={false}
            showValue={false}
            liquidColor={phaseInfo.accent}
            glassColor={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}
            width={34}
            height={72}
            radius={12}
            ticks={0}
            ariaLabel={`${phaseInfo.label} progress`}
          />
          <div
            className={`tnum flex items-center font-mono text-[46px] leading-none font-bold tracking-tight ${
              isBreak ? phaseInfo.textClass : 'text-[var(--ink)]'
            }`}
            aria-label={formattedClock}
          >
            <Counter value={mins} minDigits={2} fontSize={46} fontWeight={700} textColor="currentColor" gap={0} padding={0} fade={4} />
            <span className="mx-0.5 opacity-80">:</span>
            <Counter value={secs} minDigits={2} fontSize={46} fontWeight={700} textColor="currentColor" gap={0} padding={0} fade={4} />
          </div>
        </div>

        <span className="mt-3 font-mono text-[11px] text-[var(--ink-3)] tnum">
          {isTimerRunning
            ? `${progress}% · in progress`
            : hasElapsed
              ? `${progress}% · paused`
              : isBreak
                ? `${Math.round(phaseInfo.duration / 60)}m recharge`
                : '25m focus sprint'}
        </span>

        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[var(--track-bg)]">
          <div
            className="h-full rounded-full"
            style={{ width: `${progress}%`, backgroundColor: phaseInfo.accent }}
          />
        </div>
      </div>

      {/* Cockpit Controls */}
      <div className="mt-5 flex w-full flex-col gap-2.5">
        {isBreak ? (
          <SpecularButton
            size="md"
            radius={14}
            tint={phaseInfo.accent}
            tintOpacity={0.22}
            textColor={palette.ink}
            lineColor={phaseInfo.accent}
            onClick={skipBreak}
            className="w-full font-semibold"
          >
            <HugeiconsIcon icon={Coffee01Icon} size={16} strokeWidth={2} />
            Skip Break
          </SpecularButton>
        ) : (
          <SpecularButton
            size="md"
            radius={14}
            tint={isTimerRunning ? '#f59e0b' : '#4f8dff'}
            tintOpacity={0.24}
            textColor={palette.ink}
            lineColor={isTimerRunning ? '#fbbf24' : '#60a5fa'}
            onClick={() => (isTimerRunning ? pauseTimer() : resumeTimer(task))}
            className="w-full font-semibold"
          >
            <HugeiconsIcon icon={isTimerRunning ? PauseIcon : PlayIcon} size={16} strokeWidth={2.2} />
            {isTimerRunning ? 'Pause Focus' : hasElapsed ? 'Resume Focus' : 'Start Focus'}
          </SpecularButton>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={localCompleted || isDeleted}
            onClick={() => {
              if (!localCompleted) onToggle(task._id);
              completeTimer();
              onClose();
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
              localCompleted || isDeleted
                ? 'cursor-not-allowed border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-3)]'
                : 'bg-emerald-500 text-black hover:brightness-110 active:scale-[0.98]'
            }`}
          >
            <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={2.4} />
            {localCompleted ? 'Completed' : 'Finish Task'}
          </button>

          {!isBreak && hasElapsed && (
            <WarmTooltip content="Reset timer" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-3)] transition hover:text-[var(--ink)]"
              >
                <HugeiconsIcon icon={RotateLeft01Icon} size={15} strokeWidth={2} />
              </button>
            </WarmTooltip>
          )}
        </div>
      </div>
    </SpotlightCard>
  );

  return (
    <BitDialog open={true} onClose={onClose} ariaLabelledBy={titleId} maxWidthClass="max-w-4xl">
      <div className="flex max-h-[88vh] flex-col overflow-hidden">
        {/* Top Utility Bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] px-6 py-3.5 sm:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <StatusMark
              status={statusMarkValue}
              size={14}
              color={priorityMeta.hex}
              doneColor="#2dd4a0"
              errorColor="#f43f5e"
              strike={false}
            />
            <span className={`text-xs font-medium ${localCompleted ? 'text-[var(--ink-3)]' : priorityMeta.textClass}`}>
              {priorityMeta.label} priority
            </span>

            {task.isLongTerm && (
              <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-400">
                Long-term
              </span>
            )}

            {isOverdue && (
              <span className="text-xs font-medium text-rose-400">· Overdue</span>
            )}

            {isTimerRunning && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400">
                <span className="live-dot !h-1.5 !w-1.5 text-blue-400" />
                Focusing
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!isDeleted && onEdit && (
              <WarmTooltip content="Edit task" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  aria-label="Edit task"
                  className="grid h-8 w-8 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
                >
                  <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={1.9} />
                </button>
              </WarmTooltip>
            )}

            {!isDeleted && !isArchived && onArchive && (
              <WarmTooltip content="Archive task" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
                <button
                  type="button"
                  onClick={() => {
                    onArchive(task._id);
                    onClose();
                  }}
                  aria-label="Archive task"
                  className="grid h-8 w-8 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-amber-500/12 hover:text-amber-500 dark:hover:text-amber-400"
                >
                  <HugeiconsIcon icon={Archive02Icon} size={15} strokeWidth={1.9} />
                </button>
              </WarmTooltip>
            )}

            <WarmTooltip content="Close" shortcut="Esc" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close task details"
                className="grid h-8 w-8 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
              </button>
            </WarmTooltip>
          </div>
        </header>

        {/* Two-Column Body */}
        <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1fr_328px] md:overflow-hidden">
          {/* Left: Task Document Canvas */}
          <div className="flex min-h-0 flex-col justify-between p-6 sm:p-8 md:overflow-y-auto custom-scrollbar">
            <div>
              {/* Interactive Title Row */}
              <div className="mb-4 flex items-start gap-3.5">
                {!isDeleted && (
                  <div className="pt-1">
                    <SpringCheck
                      label=""
                      strike="none"
                      checked={localCompleted}
                      onChange={handleToggleComplete}
                      color={palette.ink}
                      fillColor={priorityMeta.hex}
                      checkColor="#06070b"
                      boxSize={22}
                      boxRadius={7}
                      ariaLabel={`Mark "${task.title}" as ${localCompleted ? 'pending' : 'completed'}`}
                      className="!min-h-0 !gap-0"
                    />
                  </div>
                )}

                <h1
                  id={titleId}
                  className={`min-w-0 flex-1 break-words text-2xl sm:text-[26px] font-semibold tracking-tight leading-snug ${
                    localCompleted ? 'line-through text-[var(--ink-3)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {task.title}
                </h1>
              </div>

              {/* Compact Metadata Strip */}
              <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] pb-5 text-xs text-[var(--ink-3)]">
                <span className={`tnum inline-flex items-center gap-1.5 ${isOverdue ? 'font-medium text-rose-400' : ''}`}>
                  <HugeiconsIcon icon={Calendar03Icon} size={13} strokeWidth={1.9} />
                  {task.dueDate ? `Due ${formatDateLabel(String(task.dueDate))}` : 'No due date'}
                </span>

                {displayFocusSeconds > 0 && (
                  <span className="tnum inline-flex items-center gap-1.5 text-violet-400">
                    <HugeiconsIcon icon={Clock01Icon} size={13} strokeWidth={1.9} />
                    {formatDuration(displayFocusSeconds)} focused
                    {sessionPomodoros > 0 ? ` · ${sessionPomodoros} pomodoro${sessionPomodoros > 1 ? 's' : ''}` : ''}
                  </span>
                )}

                {totalSubtasksCount > 0 && (
                  <span className="tnum inline-flex items-center gap-1.5">
                    {completedSubtasksCount}/{totalSubtasksCount} subtasks
                  </span>
                )}

                {task.tags && task.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {task.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[var(--chip-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-2)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes / Description */}
              {task.description ? (
                <section className="mb-7">
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel-elevated)]/45 px-5 py-4">
                    <div className="prose prose-sm dark:prose-invert max-w-none leading-relaxed text-[var(--ink-2)]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{task.description}</ReactMarkdown>
                    </div>
                  </div>
                </section>
              ) : (
                !isDeleted &&
                onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    className="mb-7 w-full rounded-2xl border border-dashed border-[var(--line)] px-4 py-3.5 text-left text-xs text-[var(--ink-3)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink-2)]"
                  >
                    + Add markdown notes, links, or acceptance criteria...
                  </button>
                )
              )}

              {/* Subtasks Checklist */}
              {totalSubtasksCount > 0 && (
                <section className="mb-7">
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
                      Subtasks
                    </h2>
                    <span className="tnum font-mono text-[11px] text-[var(--ink-3)]">
                      {completedSubtasksCount}/{totalSubtasksCount}
                    </span>
                  </div>

                  <div className="mb-3 h-[3px] w-full overflow-hidden rounded-full bg-[var(--track-bg)]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        subtaskProgress === 100 ? 'bg-emerald-400' : 'bg-[var(--to)]'
                      }`}
                      style={{ width: `${subtaskProgress}%` }}
                    />
                  </div>

                  <div className="space-y-1">
                    {localSubtasks.map((st, idx) => (
                      <div
                        key={st._id ?? idx}
                        className="rounded-xl px-2.5 py-2 transition hover:bg-[var(--panel-elevated)]/80"
                      >
                        <SpringCheck
                          label={st.title}
                          checked={st.isCompleted}
                          disabled={isDeleted}
                          onChange={() => handleSubtaskToggle(idx)}
                          color={palette.ink}
                          fillColor="#2dd4a0"
                          checkColor="#06070b"
                          boxSize={18}
                          boxRadius={6}
                          fontSize={14}
                          doneOpacity={0.45}
                          ariaLabel={`Toggle subtask ${st.title}`}
                          className="!min-h-0 w-full items-start [&>span:first-child]:mt-0.5"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Focus History */}
              {sessions.length > 0 && (
                <section className="mb-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
                      Session History
                    </h2>
                    <span className="tnum font-mono text-[11px] text-[var(--ink-3)]">
                      {sessions.length} session{sessions.length > 1 ? 's' : ''} · {formatDuration(totalSessionSeconds)}
                    </span>
                  </div>
                  <AnimatedList
                    items={historyItems}
                    theme={palette.theme}
                    frame={false}
                    animation="slide"
                    stagger={0.04}
                    showGradients={false}
                    enableArrowNavigation={false}
                    maxHeight={180}
                    width="100%"
                  />
                </section>
              )}
            </div>

            {/* Quiet Bottom Bar */}
            <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
              <span className="tnum text-xs text-[var(--ink-3)]">
                Created {formatDateLabel(task.createdAt)}
              </span>

              <HoldButton
                size="sm"
                radius={12}
                holdTime={850}
                backgroundColor={isDark ? 'rgba(244, 63, 94, 0.12)' : 'rgba(244, 63, 94, 0.08)'}
                fillColor="#f43f5e"
                textColor="#fb7185"
                fillTextColor="#ffffff"
                icon={<HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />}
                doneLabel="Deleted"
                onHold={() => {
                  onDelete(task._id);
                  onClose();
                }}
              >
                Hold to Delete
              </HoldButton>
            </footer>
          </div>

          {/* Right: Calm Focus Cockpit */}
          <aside className="flex flex-col justify-center border-t border-[var(--line)] bg-[var(--bg)]/45 p-6 sm:p-7 md:border-l md:border-t-0">
            {focusCockpitInner}

            <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--ink-3)]">
              Timer continues in the floating pill if you close this modal.
            </p>
          </aside>
        </div>
      </div>
    </BitDialog>
  );
};

export default TaskDetailModal;
