import { useId, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  PlusSignIcon,
  Search01Icon,
  Cancel01Icon,
  Edit02Icon,
  Delete02Icon,
  Tag01Icon,
  StarIcon,
} from '@hugeicons/core-free-icons';
import { useTags } from '../hooks/useTags';
import { useBitPalette, useTheme } from '../context/ThemeContext';
import type { Tag, CreateTagPayload, UpdateTagPayload } from '../types/tag';
import BitDialog from '../components/ui/BitDialog';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import SpotlightCard from '../components/bits/SpotlightCard';
import SpecularButton from '../components/bits/SpecularButton';
import SquishSwitch from '../components/bits/SquishSwitch';
import HoldButton from '../components/bits/HoldButton';
import CountUp from '../components/bits/CountUp';
import PixelCard from '../components/bits/PixelCard';
import LatticeLoader from '../components/bits/LatticeLoader';
import Magnet from '../components/bits/Magnet';

const PRESET_COLORS = [
  '#818cf8',
  '#4f8dff',
  '#38bdf8',
  '#2dd4a0',
  '#ffb347',
  '#f43f5e',
  '#ff5fa8',
  '#9b7bff',
];

const isValidHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

interface CreateTagModalProps {
  existingNames: string[];
  onClose: () => void;
  onCreate: (payload: CreateTagPayload) => Promise<Tag>;
}

const CreateTagModal = ({ existingNames, onClose, onCreate }: CreateTagModalProps) => {
  const titleId = useId();
  const { isDark } = useTheme();
  const palette = useBitPalette();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [customColor, setCustomColor] = useState('');
  const [description, setDescription] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState('');

  const activeColor = customColor && isValidHex(customColor) ? customColor : color;

  const handleNameChange = (v: string) => {
    setName(v);
    const trimmed = v.trim().toLowerCase();
    if (trimmed && existingNames.includes(trimmed)) {
      setNameError('A tag with this name already exists');
    } else if (trimmed && !/^[a-z0-9\-_]+$/i.test(trimmed)) {
      setNameError('Only letters, numbers, hyphens, and underscores');
    } else {
      setNameError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameError || !name.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim().toLowerCase(),
        color: activeColor,
        isDefault,
        description: description.trim() || undefined,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BitDialog open={true} onClose={onClose} ariaLabelledBy={titleId} maxWidthClass="max-w-md">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
        <h1 id={titleId} className="text-lg font-semibold text-[var(--ink)]">
          New Tag
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close new tag dialog"
          className="grid h-8 w-8 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-3)] hover:text-[var(--ink)]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--panel-elevated)] px-4 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">Preview</span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: `${activeColor}1f`,
              borderColor: `${activeColor}55`,
              color: isDark ? activeColor : '#0f172a',
            }}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: activeColor }} />
            #{name.trim().toLowerCase() || 'tag-name'}
          </span>
        </div>

        <div>
          <label htmlFor="new-tag-name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
            Tag name *
          </label>
          <div className="flex items-center gap-2.5">
            <span className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-[var(--line)]" style={{ background: activeColor }} />
            <input
              id="new-tag-name"
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              maxLength={30}
              placeholder="e.g. work, urgent, personal"
              className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none focus:border-indigo-400"
              autoFocus
            />
          </div>
          {nameError && <p className="mt-1.5 text-xs text-rose-400">{nameError}</p>}
        </div>

        <div>
          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
            Color
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => {
                  setColor(c);
                  setCustomColor('');
                }}
                className={`h-7 w-7 rounded-full border-2 transition-transform ${
                  color === c && !customColor ? 'scale-110 border-white ring-2 ring-indigo-400' : 'border-transparent hover:scale-105'
                }`}
                style={{ background: c }}
              />
            ))}
            <input
              type="text"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              placeholder="#hex"
              maxLength={7}
              className="w-20 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)] outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
            Description (optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={100}
            placeholder="Short description…"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none focus:border-indigo-400"
          />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--panel-elevated)] px-4 py-3">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">Default tag</p>
            <p className="text-xs text-[var(--ink-3)]">Auto-applied to new tasks</p>
          </div>
          <SquishSwitch
            checked={isDefault}
            onChange={setIsDefault}
            width={48}
            height={26}
            trackColor={isDark ? '#272a3a' : '#cbd5e1'}
            trackOnColor="#818cf8"
            thumbColor="#ffffff"
            thumbOnColor="#ffffff"
            ariaLabel="Set as default tag"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] py-2.5 text-sm font-medium text-[var(--ink-2)] transition hover:text-[var(--ink)]"
          >
            Cancel
          </button>
          <SpecularButton
            type="submit"
            size="sm"
            radius={12}
            tint="#818cf8"
            tintOpacity={0.28}
            textColor={palette.ink}
            lineColor="#a5b4fc"
            disabled={!name.trim() || !!nameError || submitting || (!!customColor && !isValidHex(customColor))}
            className="flex-1 font-semibold"
          >
            {submitting ? 'Creating…' : 'Create Tag'}
          </SpecularButton>
        </div>
      </form>
    </BitDialog>
  );
};

interface TagRowProps {
  tag: Tag;
  onUpdate: (id: string, payload: UpdateTagPayload) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const TagRow = ({ tag, onUpdate, onDelete }: TagRowProps) => {
  const { isDark } = useTheme();
  const palette = useBitPalette();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(tag.name);
  const [color, setColor] = useState(tag.color);
  const [customColor, setCustomColor] = useState('');
  const [description, setDescription] = useState(tag.description ?? '');
  const [isDefault, setIsDefault] = useState(tag.isDefault);

  const activeColor = customColor && isValidHex(customColor) ? customColor : color;

  const resetEdit = () => {
    setName(tag.name);
    setColor(tag.color);
    setCustomColor('');
    setDescription(tag.description ?? '');
    setIsDefault(tag.isDefault);
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate(tag._id, {
        name: name.trim().toLowerCase(),
        color: activeColor,
        description: description.trim() || undefined,
        isDefault,
      });
      setEditing(false);
      setCustomColor('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={`color-mix(in oklab, ${tag.color} 24%, transparent)`}
      intensity={0.75}
      className="flex flex-col justify-between !rounded-3xl !p-5"
    >
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-[var(--line)]"
              style={{ backgroundColor: tag.color, boxShadow: `0 0 10px ${tag.color}66` }}
            />
            <span className="truncate text-base font-semibold text-[var(--ink)]">#{tag.name}</span>
          </div>

          {tag.isDefault && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              <HugeiconsIcon icon={StarIcon} size={10} strokeWidth={2.4} />
              default
            </span>
          )}
        </div>

        <p className="min-h-[20px] line-clamp-2 text-xs leading-relaxed text-[var(--ink-3)]">
          {tag.description || 'No description'}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5">
        <div className="tnum font-mono text-xs text-[var(--ink-3)]">
          <strong className="font-semibold text-[var(--ink-2)]">
            <CountUp to={tag.taskCount ?? 0} duration={0.7} />
          </strong>{' '}
          {tag.taskCount === 1 ? 'task' : 'tasks'}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-label={`Edit tag ${tag.name}`}
            className={`rounded-xl p-2 transition ${
              editing ? 'bg-[var(--chip-bg)] text-[var(--ink)]' : 'text-[var(--ink-3)] hover:bg-[var(--hover-bg)] hover:text-[var(--ink)]'
            }`}
          >
            <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={2} />
          </button>

          <HoldButton
            size="sm"
            radius={12}
            holdTime={850}
            backgroundColor={isDark ? 'rgba(244, 63, 94, 0.14)' : 'rgba(244, 63, 94, 0.1)'}
            fillColor="#f43f5e"
            textColor={isDark ? '#fb7185' : '#e11d48'}
            fillTextColor="#ffffff"
            icon={<HugeiconsIcon icon={Delete02Icon} size={13} strokeWidth={2} />}
            doneLabel="Deleted"
            onHold={() => void onDelete(tag._id)}
            className="!h-8 !px-2.5 !text-[11px]"
          >
            Hold
          </HoldButton>
        </div>
      </div>

      {editing && (
        <div className="mt-4 flex flex-col gap-4 border-t border-[var(--line)] pt-4">
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: activeColor }} />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-1.5 text-sm text-[var(--ink)] outline-none focus:border-indigo-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setCustomColor('');
                }}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${
                  color === c && !customColor ? 'scale-110 border-white ring-2 ring-indigo-400' : 'border-transparent hover:scale-105'
                }`}
                style={{ background: c }}
              />
            ))}
            <input
              type="text"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              placeholder="#hex"
              maxLength={7}
              className="w-20 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-2.5 py-1 font-mono text-xs text-[var(--ink)] outline-none"
            />
          </div>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={100}
            placeholder="Description (optional)"
            className="rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none focus:border-indigo-400"
          />

          <div className="flex items-center justify-between gap-4">
            <SquishSwitch
              checked={isDefault}
              onChange={setIsDefault}
              label="Default tag"
              width={44}
              height={24}
              trackColor={isDark ? '#272a3a' : '#cbd5e1'}
              trackOnColor="#818cf8"
              thumbColor="#ffffff"
              thumbOnColor="#ffffff"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetEdit}
                className="rounded-xl border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !name.trim() || (!!customColor && !isValidHex(customColor))}
                className="rounded-xl bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </SpotlightCard>
  );
};

const TagsPage = () => {
  const { tags, loading, error, createTag, updateTag, deleteTag } = useTags();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const palette = useBitPalette();

  const filtered = tags.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.description ?? '').toLowerCase().includes(search.toLowerCase()),
  );

  const existingNames = tags.map((t) => t.name);

  return (
    <div>
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <BlurText
            text="Tags"
            animateBy="words"
            direction="top"
            delay={70}
            className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl"
          />
          <div className="mt-3 flex items-center gap-3">
            <span className="live-dot text-[var(--down)]" aria-hidden="true" />
            <ShinyText
              text={`${tags.length} tag${tags.length === 1 ? '' : 's'} · ${tags.filter((t) => t.isDefault).length} default`}
              speed={3}
              color={palette.muted}
              shineColor={palette.ink}
              className="text-base font-medium"
            />
          </div>
        </div>

        <Magnet padding={36} magnetStrength={4}>
          <SpecularButton
            id="new-tag-btn"
            size="sm"
            radius={14}
            tint="#818cf8"
            tintOpacity={0.28}
            textColor={palette.ink}
            lineColor="#a5b4fc"
            onClick={() => setShowModal(true)}
            className="font-semibold"
          >
            <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.2} />
            New Tag
          </SpecularButton>
        </Magnet>
      </header>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400">
          <p className="font-semibold">Failed to load tags</p>
          <p className="mt-1 opacity-90">{error}</p>
        </div>
      )}

      {tags.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SpotlightCard theme={palette.theme} spotlightColor="rgba(129, 140, 248, 0.2)" className="!rounded-3xl !p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              <span className="h-2 w-2 rounded-full bg-indigo-400" />
              Total Tags
            </div>
            <div className="tnum mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              <CountUp to={tags.length} duration={0.8} />
            </div>
          </SpotlightCard>
          <SpotlightCard theme={palette.theme} spotlightColor="rgba(45, 212, 160, 0.2)" className="!rounded-3xl !p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              <span className="h-2 w-2 rounded-full bg-[var(--office)]" />
              Auto-Applied Defaults
            </div>
            <div className="tnum mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              <CountUp to={tags.filter((t) => t.isDefault).length} duration={0.8} />
            </div>
          </SpotlightCard>
          <SpotlightCard theme={palette.theme} spotlightColor="rgba(255, 95, 168, 0.2)" className="!rounded-3xl !p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              <span className="h-2 w-2 rounded-full bg-[var(--up)]" />
              Tagged Tasks
            </div>
            <div className="tnum mt-2 text-3xl font-semibold tracking-tight text-[var(--ink)]">
              <CountUp to={tags.reduce((acc, t) => acc + (t.taskCount ?? 0), 0)} duration={0.9} />
            </div>
          </SpotlightCard>
        </div>
      )}

      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(129, 140, 248, 0.16)"
        intensity={0.6}
        className="mb-6 !rounded-2xl !p-3"
      >
        <search className="flex items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 focus-within:border-indigo-400">
          <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
          <input
            id="tags-search"
            type="search"
            aria-label="Search tags"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tags…"
            className="w-full border-none bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
          />
        </search>
      </SpotlightCard>

      {loading ? (
        <div className="space-y-4">
          <div className="flex justify-center py-2">
            <LatticeLoader
              label="Loading tags"
              pattern="dots"
              grid={3}
              shape="round"
              color="#818cf8"
              cellSize={4}
              gap={2}
              showTimer={false}
              className="text-xs font-medium text-[var(--ink-3)]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <SpotlightCard key={i} theme={palette.theme} className="!h-32 !rounded-3xl animate-pulse" />
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <PixelCard
          variant="pink"
          theme={palette.theme}
          radius={24}
          trigger="hover"
          intro
          noFocus
          className="mx-auto mt-6 !h-auto !w-full !max-w-xl !min-h-[240px] !p-8 text-center"
        >
          <div className="flex flex-col items-center justify-center">
            <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-500/15 text-indigo-500 dark:text-indigo-400">
              <HugeiconsIcon icon={Tag01Icon} size={26} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--ink)]">
              {search ? 'No tags match your search' : 'No tags yet'}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-[var(--ink-3)]">
              {search ? 'Try another keyword' : 'Create color-coded tags to slice tasks and analytics effortlessly.'}
            </p>
          </div>
        </PixelCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tag: Tag) => (
            <TagRow key={tag._id} tag={tag} onUpdate={updateTag} onDelete={deleteTag} />
          ))}
        </div>
      )}

      {showModal && (
        <CreateTagModal existingNames={existingNames} onClose={() => setShowModal(false)} onCreate={createTag} />
      )}
    </div>
  );
};

export default TagsPage;
