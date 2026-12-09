import { useState, useEffect, useId } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Clock01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import type { Task } from '../types/task';
import BitDialog from './ui/BitDialog';
import Counter from './bits/Counter';
import SloshGauge from './bits/SloshGauge';
import SpecularButton from './bits/SpecularButton';
import { useBitPalette, useTheme } from '../context/ThemeContext';

interface FocusModalProps {
  task: Task;
  onClose: () => void;
  onComplete: () => void;
}

const FocusModal = ({ task, onClose, onComplete }: FocusModalProps) => {
  const titleId = useId();
  const { isDark } = useTheme();
  const palette = useBitPalette();
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: number | undefined;
    if (isActive) {
      interval = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setIsActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive]);

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const progress = Math.round(((25 * 60 - timeLeft) / (25 * 60)) * 100);

  return (
    <BitDialog open={true} onClose={onClose} ariaLabelledBy={titleId} maxWidthClass="max-w-md">
      <div className="relative flex flex-col items-center p-8 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close focus mode"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-3)] hover:text-[var(--ink)]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} />
        </button>

        <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-blue-500/15 text-blue-400">
          <HugeiconsIcon icon={Clock01Icon} size={24} strokeWidth={2} />
        </div>

        <span className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink-3)]">
          Focus Mode
        </span>
        <h1 id={titleId} className="mb-6 text-xl font-semibold text-[var(--ink)]">
          {task.title}
        </h1>

        <div className="mb-8 flex items-center gap-5">
          <SloshGauge
            value={progress}
            interactive={false}
            showValue={false}
            liquidColor="#4f8dff"
            glassColor={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)'}
            width={40}
            height={84}
            radius={14}
            ticks={0}
          />
          <div className="flex items-center font-mono text-6xl font-bold tnum text-[var(--ink)]">
            <Counter value={mins} minDigits={2} fontSize={56} fontWeight={700} textColor="currentColor" gap={0} padding={0} fade={4} />
            <span className="mx-0.5">:</span>
            <Counter value={secs} minDigits={2} fontSize={56} fontWeight={700} textColor="currentColor" gap={0} padding={0} fade={4} />
          </div>
        </div>

        <div className="flex w-full items-center gap-3">
          <SpecularButton
            size="md"
            radius={16}
            tint={isActive ? '#f59e0b' : '#4f8dff'}
            tintOpacity={0.25}
            textColor={palette.ink}
            lineColor={isActive ? '#fbbf24' : '#60a5fa'}
            onClick={() => setIsActive((v) => !v)}
            className="flex-1 font-semibold"
          >
            {isActive ? 'Pause' : 'Start Focus'}
          </SpecularButton>

          <button
            type="button"
            onClick={() => {
              onComplete();
              onClose();
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-semibold text-black transition hover:brightness-110"
          >
            <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={2.4} />
            Done
          </button>
        </div>
      </div>
    </BitDialog>
  );
};

export default FocusModal;
