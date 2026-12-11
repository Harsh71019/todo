import { useState, useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { HugeiconsIcon } from '@hugeicons/react';
import { AddCircleIcon, Cancel01Icon, ArrowDown01Icon, PlusSignIcon, Tick02Icon } from '@hugeicons/core-free-icons';
import type { CreateTaskPayload, UpdateTaskPayload, TaskPriority, Task } from '../types/task';
import type { Tag } from '../types/tag';
import SpotlightCard from './bits/SpotlightCard';
import SpecularButton from './bits/SpecularButton';
import JellyRadio from './bits/JellyRadio';
import SquishSwitch from './bits/SquishSwitch';
import ScrubField from './bits/ScrubField';
import { useBitPalette, useTheme } from '../context/ThemeContext';

interface TaskFormProps {
  onSubmit: (payload: CreateTaskPayload | UpdateTaskPayload) => Promise<void>;
  initialData?: Task;
  onCancel?: () => void;
  availableTags?: Tag[];
  suggestedTags?: string[];
}

const TaskForm = ({ onSubmit, initialData, onCancel, availableTags = [] }: TaskFormProps) => {
  const { isDark } = useTheme();
  const palette = useBitPalette();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const loadDraft = () => {
    if (initialData) return null;
    try {
      const saved = localStorage.getItem('tf-draft');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  };

  const draft = loadDraft();

  const [title, setTitle] = useState(initialData?.title || draft?.title || '');
  const [description, setDescription] = useState(initialData?.description || draft?.description || '');
  const [priority, setPriority] = useState<TaskPriority>(initialData?.priority || draft?.priority || 'medium');
  const [dueDate, setDueDate] = useState(
    initialData?.dueDate ? format(new Date(initialData.dueDate), 'yyyy-MM-dd') : draft?.dueDate || '',
  );

  const [tagsOverride, setTagsOverride] = useState<string[] | null>(() => {
    if (initialData) return initialData.tags ?? [];
    if (draft?.tags?.length) return draft.tags;
    return null;
  });
  const tags = tagsOverride ?? availableTags.filter((t) => t.isDefault).map((t) => t.name);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(
    initialData?.estimatedMinutes ?? (draft?.estimatedMinutes ? Number(draft.estimatedMinutes) : 0),
  );
  const [subtasks, setSubtasks] = useState<{ title: string; isCompleted: boolean }[]>(
    initialData?.subtasks || draft?.subtasks || [],
  );
  const [subtaskInput, setSubtaskInput] = useState('');
  const [isLongTerm, setIsLongTerm] = useState(initialData?.isLongTerm ?? draft?.isLongTerm ?? false);
  const [isExpanded, setIsExpanded] = useState(!!initialData || !!draft?.title);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialData) {
      localStorage.setItem(
        'tf-draft',
        JSON.stringify({
          title,
          description,
          priority,
          dueDate,
          tags: tagsOverride,
          estimatedMinutes,
          subtasks,
          isLongTerm,
        }),
      );
    }
  }, [title, description, priority, dueDate, tagsOverride, estimatedMinutes, subtasks, isLongTerm, initialData]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const keyHandler = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && dropdownOpen) {
        e.preventDefault();
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    window.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      window.removeEventListener('keydown', keyHandler);
    };
  }, [dropdownOpen]);

  const toggleTag = (tagName: string) => {
    if (tags.includes(tagName)) {
      setTagsOverride(tags.filter((t) => t !== tagName));
    } else if (tags.length < 5) {
      setTagsOverride([...tags, tagName]);
    }
  };

  const removeTag = (tagName: string) => {
    setTagsOverride(tags.filter((t) => t !== tagName));
  };

  const addSubtask = () => {
    const stTitle = subtaskInput.trim();
    if (stTitle && subtasks.length < 20) {
      setSubtasks([...subtasks, { title: stTitle, isCompleted: false }]);
      setSubtaskInput('');
    }
  };

  const removeSubtask = (index: number) => setSubtasks(subtasks.filter((_, i) => i !== index));

  const handleSubtaskKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSubtask();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        tags: tags.length > 0 ? tags : undefined,
        estimatedMinutes: estimatedMinutes || 0,
        subtasks: subtasks.length > 0 ? subtasks : undefined,
        isLongTerm,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : initialData ? null : undefined,
      });
      if (!initialData) {
        setTitle('');
        setDescription('');
        setPriority('medium');
        setDueDate('');
        setTagsOverride(null);
        setEstimatedMinutes(0);
        setSubtasks([]);
        setSubtaskInput('');
        setIsLongTerm(false);
        setIsExpanded(false);
        localStorage.removeItem('tf-draft');
      }
    } catch (err) {
      console.error('Failed to save task:', err);
      setSubmitError('Failed to save task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit(e as unknown as FormEvent);
    }
  };

  const formBody = (
    <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="w-full">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 items-center gap-3">
          <HugeiconsIcon icon={AddCircleIcon} size={20} strokeWidth={1.9} className="shrink-0 text-[var(--to)]" />
          <input
            id="task-title-input"
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--ink-3)]"
            placeholder="What needs to be done? (Press N)"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            onFocus={() => !initialData && setIsExpanded(true)}
          />
        </div>

        {initialData && onCancel && (
          <button
            type="button"
            className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink-3)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}

        <SpecularButton
          type="submit"
          size="sm"
          radius={14}
          tint="#4f8dff"
          tintOpacity={0.28}
          textColor={palette.ink}
          lineColor="#60a5fa"
          disabled={!title.trim() || isSubmitting}
        >
          {isSubmitting ? 'Saving…' : initialData ? 'Save' : 'Add Task'}
        </SpecularButton>
      </div>

      {submitError && (
        <div role="alert" className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400">
          {submitError}
        </div>
      )}

      <div
        className={`transition-all duration-300 ease-in-out ${
          isExpanded ? 'mt-4 max-h-[1100px] opacity-100 overflow-visible' : 'max-h-0 opacity-0 overflow-hidden'
        }`}
      >
        <textarea
          className="mb-4 w-full resize-none rounded-2xl border border-[var(--line)] bg-[var(--panel-elevated)] p-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none transition focus:border-[var(--to)]"
          placeholder="Add notes or markdown description (optional)"
          value={description}
          maxLength={1000}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Subtasks */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Subtasks
            </span>
            <div className="flex flex-col gap-2">
              {subtasks.map((st, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2"
                >
                  <span className="h-3.5 w-3.5 shrink-0 rounded border border-[var(--axis)]" />
                  <span className="flex-1 truncate text-sm text-[var(--ink-2)]">{st.title}</span>
                  <button
                    type="button"
                    aria-label={`Remove subtask ${st.title}`}
                    onClick={() => removeSubtask(index)}
                    className="text-[var(--ink-3)] transition hover:text-rose-400"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none transition focus:border-[var(--to)]"
                  placeholder="Add a subtask (Enter)…"
                  value={subtaskInput}
                  onChange={(e) => setSubtaskInput(e.target.value)}
                  onKeyDown={handleSubtaskKeyDown}
                />
                <button
                  type="button"
                  onClick={addSubtask}
                  disabled={!subtaskInput.trim()}
                  aria-label="Add subtask"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-2)] transition hover:text-[var(--ink)] disabled:opacity-40"
                >
                  <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {/* Tags multi-select */}
            <div className="relative z-20" ref={dropdownRef}>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Tags {tags.length > 0 && <span className="ml-1 font-mono opacity-75">({tags.length}/5)</span>}
              </span>

              <div
                role="button"
                tabIndex={0}
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((o) => !o)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setDropdownOpen((o) => !o);
                  }
                }}
                className={`flex min-h-[40px] cursor-pointer flex-wrap items-center gap-1.5 rounded-xl border bg-[var(--panel-elevated)] p-2 select-none transition ${
                  dropdownOpen ? 'border-[var(--to)]' : 'border-[var(--line)] hover:border-[var(--line-strong)]'
                }`}
              >
                {tags.length === 0 && <span className="flex-1 text-sm text-[var(--ink-3)]">Select tags…</span>}
                {tags.map((tagName) => {
                  const tagObj = availableTags.find((t) => t.name === tagName);
                  const c = tagObj?.color ?? '#818cf8';
                  return (
                    <span
                      key={tagName}
                      className="flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: `${c}1f`,
                        borderColor: `${c}4d`,
                        color: isDark ? c : '#0f172a',
                      }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c }} />
                      {tagName}
                      <button
                        type="button"
                        aria-label={`Remove tag ${tagName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTag(tagName);
                        }}
                        className="opacity-70 hover:opacity-100"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.5} />
                      </button>
                    </span>
                  );
                })}
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={15}
                  strokeWidth={2}
                  className={`ml-auto shrink-0 text-[var(--ink-3)] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                />
              </div>

              {dropdownOpen && (
                <div
                  role="listbox"
                  aria-multiselectable="true"
                  className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel-solid)] shadow-2xl"
                >
                  {availableTags.length === 0 ? (
                    <div className="px-4 py-3 text-center text-xs text-[var(--ink-3)]">
                      No tags yet — create one in{' '}
                      <Link to="/tags" className="text-[var(--to)] hover:underline">
                        Tags
                      </Link>
                    </div>
                  ) : (
                    <ul className="max-h-48 overflow-y-auto py-1 custom-scrollbar">
                      {availableTags.map((tag) => {
                        const selected = tags.includes(tag.name);
                        const disabled = !selected && tags.length >= 5;
                        return (
                          <li
                            key={tag._id}
                            role="option"
                            aria-selected={selected}
                            onClick={() => !disabled && toggleTag(tag.name)}
                            className={`flex items-center gap-3 px-3.5 py-2 text-sm transition ${
                              disabled
                                ? 'cursor-not-allowed opacity-40'
                                : selected
                                  ? 'cursor-pointer bg-blue-500/10 text-[var(--ink)]'
                                  : 'cursor-pointer text-[var(--ink-2)] hover:bg-[var(--hover-bg)]'
                            }`}
                          >
                            <span
                              className={`grid h-4 w-4 shrink-0 place-items-center rounded border transition ${
                                selected ? 'border-transparent text-black' : 'border-[var(--axis)]'
                              }`}
                              style={selected ? { backgroundColor: tag.color } : undefined}
                            >
                              {selected && <HugeiconsIcon icon={Tick02Icon} size={11} strokeWidth={3} />}
                            </span>
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tag.color }} />
                            <span className="flex-1 truncate">{tag.name}</span>
                            {tag.isDefault && (
                              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-400">
                                default
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* ScrubField for Estimated Minutes + Due Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-end">
              <div>
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                  Est. Time (Drag)
                </span>
                <ScrubField
                  label="Est"
                  suffix="m"
                  value={estimatedMinutes}
                  min={0}
                  max={480}
                  step={5}
                  size="md"
                  accent={isDark ? '#4f8dff' : '#2563eb'}
                  chipColor={palette.surfaceAlt}
                  onChange={setEstimatedMinutes}
                  className="w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                  Due Date
                </label>
                <input
                  type="date"
                  className="h-[34px] w-full rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)] px-3 text-xs text-[var(--ink)] outline-none transition focus:border-[var(--to)]"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {/* JellyRadio Priority + SquishSwitch Long-Term */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                  Priority
                </span>
                <JellyRadio
                  items={[
                    { value: 'low', label: 'Low' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'high', label: 'High' },
                  ]}
                  value={priority}
                  onChange={(v) => setPriority(v as TaskPriority)}
                  size="sm"
                  chipColor={palette.surfaceAlt}
                  activeColor={priority === 'high' ? '#f43f5e' : priority === 'medium' ? '#f59e0b' : '#2dd4a0'}
                  textColor={palette.muted}
                  activeTextColor="#06070b"
                  ariaLabel="Task priority"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                  24h+
                </span>
                <SquishSwitch
                  checked={isLongTerm}
                  onChange={setIsLongTerm}
                  label="Long-Term"
                  width={48}
                  height={26}
                  trackColor={isDark ? '#272a3a' : '#cbd5e1'}
                  trackOnColor="#4f8dff"
                  thumbColor="#ffffff"
                  thumbOnColor="#ffffff"
                  ariaLabel="Mark as long-term task"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );

  if (initialData) {
    return formBody;
  }

  return (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor="rgba(79, 141, 255, 0.22)"
      intensity={0.75}
      spotlightSize={380}
      className="mb-6 !rounded-3xl !p-4 sm:!p-5 !overflow-visible"
    >
      {formBody}
    </SpotlightCard>
  );
};

export default TaskForm;
