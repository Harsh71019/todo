import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { format } from 'date-fns';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Calendar03Icon,
  Clock01Icon,
  Edit02Icon,
  Copy01Icon,
  Archive02Icon,
  Delete02Icon,
  Undo02Icon,
  Target02Icon,
  ArrowRight01Icon,
} from '@hugeicons/core-free-icons';
import type { Task } from '../types/task';
import { useTimer } from '../context/TimerContext';
import { useBitPalette, useTheme } from '../context/ThemeContext';
import SpotlightCard from './bits/SpotlightCard';
import BorderGlow from './bits/BorderGlow';
import ElectricBorder from './bits/ElectricBorder';
import SpringCheck from './bits/SpringCheck';
import StatusMark from './bits/StatusMark';
import SwipeRow, { type SwipeAction } from './bits/SwipeRow';
import HoldButton from './bits/HoldButton';
import WarmTooltip from './bits/WarmTooltip';

export type TaskViewMode = 'bento' | 'swipe';

interface TaskCardProps {
  task: Task;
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

const TaskCard = ({
  task,
  viewMode = 'bento',
  onToggle,
  onDelete,
  onEdit,
  onDuplicate,
  onFocusStart,
  onRestore,
  onPermanentDelete,
  onArchive,
  onUnarchive,
}: TaskCardProps) => {
  const isCompleted = task.status === 'completed';
  const isDeleted = task.isDeleted;
  const isArchived = task.isArchived;
  const { activeTask, isActive: isTimerActive } = useTimer();
  const isFocused = activeTask?._id === task._id;
  const isTimerRunning = isFocused && isTimerActive;
  const { isDark } = useTheme();
  const palette = useBitPalette();

  const isOverdue = (() => {
    if (!task.dueDate || task.status !== 'pending') return false;
    const endOfDueDay = new Date(task.dueDate);
    endOfDueDay.setHours(23, 59, 59, 999);
    return endOfDueDay < new Date();
  })();

  const priorityMeta = {
    high: {
      hex: '#f43f5e',
      label: 'High',
      textClass: 'text-rose-600 dark:text-rose-400',
    },
    medium: {
      hex: '#ffb347',
      label: 'Medium',
      textClass: 'text-amber-600 dark:text-amber-400',
    },
    low: {
      hex: '#2dd4a0',
      label: 'Low',
      textClass: 'text-emerald-600 dark:text-emerald-400',
    },
  }[task.priority];

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const sameYear = date.getFullYear() === now.getFullYear();
    return format(date, sameYear ? 'MMM d' : 'MMM d, yyyy');
  };

  const formatFocusTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
  };

  const completedSubtasksCount = task.subtasks?.filter((st) => st.isCompleted).length || 0;
  const totalSubtasksCount = task.subtasks?.length || 0;
  const subtaskProgress = totalSubtasksCount > 0 ? (completedSubtasksCount / totalSubtasksCount) * 100 : 0;

  const statusMarkValue = isDeleted
    ? 'cancelled'
    : isFocused
      ? 'running'
      : isCompleted
        ? 'done'
        : 'pending';

  // ---------------- SWIPE ROW MODE ----------------
  if (viewMode === 'swipe') {
    const swipeActions: SwipeAction[] = isDeleted
      ? [
          ...(onPermanentDelete
            ? [
                {
                  id: 'purge',
                  label: 'Purge',
                  color: '#f43f5e',
                  icon: <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />,
                  onSelect: () => onPermanentDelete(task._id),
                },
              ]
            : []),
          ...(onRestore
            ? [
                {
                  id: 'restore',
                  label: 'Restore',
                  color: '#10b981',
                  icon: <HugeiconsIcon icon={Undo02Icon} size={16} strokeWidth={2} />,
                  onSelect: () => onRestore(task._id),
                },
              ]
            : []),
        ]
      : [
          {
            id: 'trash',
            label: 'Trash',
            color: '#f43f5e',
            icon: <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />,
            onSelect: () => onDelete(task._id),
          },
          ...(isArchived && onUnarchive
            ? [
                {
                  id: 'unarchive',
                  label: 'Restore',
                  color: '#f59e0b',
                  icon: <HugeiconsIcon icon={Archive02Icon} size={16} strokeWidth={2} />,
                  onSelect: () => onUnarchive(task._id),
                },
              ]
            : !isArchived && onArchive
              ? [
                  {
                    id: 'archive',
                    label: 'Archive',
                    color: '#f59e0b',
                    icon: <HugeiconsIcon icon={Archive02Icon} size={16} strokeWidth={2} />,
                    onSelect: () => onArchive(task._id),
                  },
                ]
              : []),
          ...(!isCompleted && onFocusStart
            ? [
                {
                  id: 'focus',
                  label: 'Focus',
                  color: '#3b82f6',
                  icon: <HugeiconsIcon icon={Target02Icon} size={16} strokeWidth={2} />,
                  onSelect: () => onFocusStart(task),
                },
              ]
            : []),
        ];

    return (
      <SwipeRow
        actions={swipeActions}
        rowColor={isDark ? '#10131e' : '#ffffff'}
        drawerColor={isDark ? '#181c2c' : '#e2e8f0'}
        actionColor="#f43f5e"
        textColor={palette.ink}
        height={72}
        radius={18}
        direction="left"
        fullSwipe={true}
        label={`Task ${task.title}`}
        className="border border-[var(--line)] rounded-[18px]"
      >
        <div className="flex w-full min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {!isDeleted ? (
              <SpringCheck
                label={task.title}
                strike="left"
                checked={isCompleted}
                onChange={() => onToggle(task._id)}
                color={palette.ink}
                fillColor={priorityMeta.hex}
                checkColor="#06070b"
                boxSize={20}
                boxRadius={6}
                fontSize={15}
                ariaLabel={`Toggle ${task.title}`}
                className="min-w-0 max-w-full [&>span:last-child]:min-w-0 [&>span:last-child]:truncate"
              />
            ) : (
              <span className="truncate text-sm font-medium line-through text-rose-400/70">
                {task.title}
              </span>
            )}

            {isOverdue && !isDeleted && !isCompleted && (
              <span className="shrink-0 text-[11px] font-semibold text-rose-400">
                Overdue
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {task.tags?.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="hidden sm:inline-block rounded-full bg-[var(--chip-bg)] px-2.5 py-0.5 text-[11px] text-[var(--ink-3)]"
              >
                #{tag}
              </span>
            ))}
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: priorityMeta.hex }} />
            {!isDeleted && !isCompleted && onFocusStart && (
              <button
                type="button"
                aria-label="Open focus mode"
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusStart(task);
                }}
                className="grid h-8 w-8 place-items-center rounded-xl text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--to)]"
              >
                <HugeiconsIcon icon={Target02Icon} size={15} strokeWidth={2} />
              </button>
            )}
            {!isDeleted && onEdit && (
              <button
                type="button"
                aria-label="Edit task"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(task);
                }}
                className="grid h-8 w-8 place-items-center rounded-xl text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
              >
                <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </SwipeRow>
    );
  }

  // ---------------- LINEAR / THINGS-3 INSPIRED SQUARE SPOTLIGHT CARD ----------------
  const spotlightColor = isDeleted
    ? 'rgba(244, 63, 94, 0.22)'
    : isFocused
      ? 'rgba(79, 141, 255, 0.34)'
      : `color-mix(in oklab, ${priorityMeta.hex} 26%, transparent)`;

  const cardContent = (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={spotlightColor}
      intensity={isCompleted ? 0.35 : 0.78}
      spotlightSize={320}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('a')) return;
        onFocusStart?.(task);
      }}
      className={`group/card relative flex min-h-[224px] w-full cursor-pointer flex-col justify-between !rounded-3xl !p-5 transition-opacity duration-200 ${
        isDeleted ? 'opacity-80' : isCompleted ? 'opacity-65' : ''
      }`}
    >
      {/* Top row: minimal priority dot + label on left, hover-revealed actions on right */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <StatusMark
            status={statusMarkValue}
            size={14}
            color={priorityMeta.hex}
            doneColor="#2dd4a0"
            errorColor="#f43f5e"
            strike={false}
          />
          <span className={`text-xs font-medium ${isCompleted ? 'text-[var(--ink-3)]' : priorityMeta.textClass}`}>
            {priorityMeta.label}
          </span>
          {isFocused && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-400">
              <span className="live-dot !h-1.5 !w-1.5 text-blue-400" />
              Live
            </span>
          )}
          {isOverdue && !isDeleted && !isCompleted && (
            <span className="text-[11px] font-medium text-rose-400">· Overdue</span>
          )}
        </div>

        {!isDeleted && (
          <div className="flex shrink-0 items-center gap-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
            {onEdit && (
              <WarmTooltip content="Edit" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
                <button
                  type="button"
                  aria-label="Edit task"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(task);
                  }}
                  className="grid h-7 w-7 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
                >
                  <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={1.9} />
                </button>
              </WarmTooltip>
            )}
            {onDuplicate && (
              <WarmTooltip content="Duplicate" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
                <button
                  type="button"
                  aria-label="Duplicate task"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate(task);
                  }}
                  className="grid h-7 w-7 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
                >
                  <HugeiconsIcon icon={Copy01Icon} size={14} strokeWidth={1.9} />
                </button>
              </WarmTooltip>
            )}
            {isArchived
              ? onUnarchive && (
                  <WarmTooltip content="Unarchive" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
                    <button
                      type="button"
                      aria-label="Unarchive task"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnarchive(task._id);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-amber-500/15 hover:text-amber-400"
                    >
                      <HugeiconsIcon icon={Archive02Icon} size={14} strokeWidth={1.9} />
                    </button>
                  </WarmTooltip>
                )
              : onArchive && (
                  <WarmTooltip content="Archive" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
                    <button
                      type="button"
                      aria-label="Archive task"
                      onClick={(e) => {
                        e.stopPropagation();
                        onArchive(task._id);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-amber-500/15 hover:text-amber-400"
                    >
                      <HugeiconsIcon icon={Archive02Icon} size={14} strokeWidth={1.9} />
                    </button>
                  </WarmTooltip>
                )}
            <WarmTooltip content="Trash" surfaceColor={palette.tooltipBg} inkColor={palette.tooltipInk}>
              <button
                type="button"
                aria-label="Move to trash"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(task._id);
                }}
                className="grid h-7 w-7 place-items-center rounded-lg text-[var(--ink-3)] transition hover:bg-rose-500/15 hover:text-rose-400"
              >
                <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.9} />
              </button>
            </WarmTooltip>
          </div>
        )}
      </div>

      {/* Middle: Clean typographic hierarchy with generous breathing room */}
      <div className="my-auto flex min-h-0 min-w-0 flex-col gap-2 py-2">
        {!isDeleted ? (
          <div onClick={(e) => e.stopPropagation()} className="min-w-0">
            <SpringCheck
              label={task.title}
              strike="left"
              checked={isCompleted}
              onChange={() => onToggle(task._id)}
              color={palette.ink}
              fillColor={priorityMeta.hex}
              checkColor="#06070b"
              boxSize={20}
              boxRadius={6}
              fontSize={16}
              doneOpacity={0.42}
              ariaLabel={`Mark "${task.title}" as ${isCompleted ? 'pending' : 'completed'}`}
              className="!min-h-0 w-full min-w-0 items-start !font-medium !leading-snug [&>span:first-child]:mt-0.5 [&>span:last-child]:min-w-0 [&>span:last-child]:flex-1 [&>span:last-child>span:first-child]:line-clamp-2 [&>span:last-child>span:first-child]:overflow-hidden [&>span:last-child>span:first-child]:break-words"
            />
          </div>
        ) : (
          <h3 className="line-clamp-2 break-words text-base font-medium leading-snug line-through text-rose-400/75">
            {task.title}
          </h3>
        )}

        {task.description && (
          <div
            className={`pl-7 line-clamp-2 break-words text-[13px] leading-relaxed [&>ol]:hidden [&>p]:inline [&>ul]:hidden ${
              isDeleted ? 'text-rose-400/50' : 'text-[var(--ink-3)]'
            }`}
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{task.description}</ReactMarkdown>
          </div>
        )}
      </div>

      {/* Bottom: Subtask progress + Tags + Clean Footer */}
      <div className="flex flex-col gap-2.5">
        {totalSubtasksCount > 0 && (
          <div className="flex items-center gap-2.5">
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-[var(--track-bg)]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  subtaskProgress === 100 ? 'bg-emerald-400' : 'bg-[var(--to)]'
                }`}
                style={{ width: `${subtaskProgress}%` }}
              />
            </div>
            <span className="tnum font-mono text-[11px] text-[var(--ink-3)]">
              {completedSubtasksCount}/{totalSubtasksCount}
            </span>
          </div>
        )}

        {task.tags && task.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {task.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[var(--chip-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-2)]"
              >
                #{tag}
              </span>
            ))}
            {task.tags.length > 2 && (
              <span className="font-mono text-[10px] text-[var(--ink-3)]">
                +{task.tags.length - 2}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3 text-xs text-[var(--ink-3)]">
          <div className="tnum flex min-w-0 items-center gap-2.5 truncate">
            <span className={`flex items-center gap-1 ${isOverdue && !isDeleted ? 'font-medium text-rose-400' : ''}`}>
              <HugeiconsIcon icon={Calendar03Icon} size={12} strokeWidth={1.9} />
              {task.dueDate ? formatDate(String(task.dueDate)) : formatDate(task.createdAt)}
            </span>

            {task.totalFocusSeconds > 0 && !isDeleted && (
              <span className="flex items-center gap-1 text-violet-400">
                <HugeiconsIcon icon={Clock01Icon} size={12} strokeWidth={1.9} />
                {task.completedPomodoros > 0 && <span>{task.completedPomodoros}× ·</span>}
                <span>{formatFocusTime(task.totalFocusSeconds)}</span>
              </span>
            )}
          </div>

          {isDeleted ? (
            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              {onRestore && (
                <button
                  type="button"
                  onClick={() => onRestore(task._id)}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400 transition hover:bg-emerald-500/25"
                >
                  <HugeiconsIcon icon={Undo02Icon} size={11} strokeWidth={2} />
                  Restore
                </button>
              )}
              {onPermanentDelete && (
                <HoldButton
                  size="sm"
                  radius={999}
                  holdTime={800}
                  backgroundColor="rgba(244, 63, 94, 0.14)"
                  fillColor="#f43f5e"
                  textColor="#fb7185"
                  fillTextColor="#ffffff"
                  doneLabel="Purged"
                  onHold={() => onPermanentDelete(task._id)}
                  className="!h-6 !px-2.5 !text-[11px]"
                >
                  Hold
                </HoldButton>
              )}
            </div>
          ) : (
            !isCompleted &&
            onFocusStart && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusStart(task);
                }}
                className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--ink-3)] transition group-hover/card:text-[var(--to)]"
              >
                Focus
                <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={2.2} />
              </button>
            )
          )}
        </div>
      </div>
    </SpotlightCard>
  );

  if (isTimerRunning) {
    return (
      <ElectricBorder
        color="#4f8dff"
        glowColor="#2dd4a0"
        chaos={0.28}
        intensity={0.55}
        thickness={1.5}
        borderRadius={24}
        theme={palette.theme}
        className="w-full"
      >
        {cardContent}
      </ElectricBorder>
    );
  }

  if (isFocused) {
    return (
      <BorderGlow
        borderRadius={24}
        glowColor="217 100% 65%"
        colors={['#4f8dff', '#2dd4a0', '#9b7bff']}
        backgroundColor="transparent"
        fillOpacity={0.22}
        animated
        className="w-full"
      >
        {cardContent}
      </BorderGlow>
    );
  }

  return cardContent;
};

export default TaskCard;
