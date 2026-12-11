import { motion } from 'motion/react';

interface TagFilterBarProps {
  tags: string[];
  activeTag: string;
  onSelect: (tag: string) => void;
  accentColor?: string;
  layoutId?: string;
}

export default function TagFilterBar({
  tags,
  activeTag,
  onSelect,
  accentColor = 'var(--to)',
  layoutId = 'tag-filter-pill',
}: TagFilterBarProps) {
  if (tags.length === 0) return null;

  const items = ['all', ...tags];

  return (
    <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar" role="group" aria-label="Filter by tag">
      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
        Tags
      </span>
      {items.map((item) => {
        const isActive = activeTag === item;
        const label = item === 'all' ? 'All' : `#${item}`;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onSelect(item)}
            aria-pressed={isActive}
            className={`relative shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              isActive
                ? 'border-transparent text-[var(--ink)]'
                : 'border-[var(--line)] bg-[var(--panel)] text-[var(--ink-3)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full border"
                style={{
                  borderColor: accentColor,
                  backgroundColor: `color-mix(in oklab, ${accentColor} 16%, transparent)`,
                }}
              />
            )}
            <span className="relative z-10" style={isActive ? { color: accentColor } : undefined}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
