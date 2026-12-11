import { useTimer } from '../context/TimerContext';
import { useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { PauseIcon, PlayIcon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { useBitPalette } from '../context/ThemeContext';
import StarBorder from './bits/StarBorder';

const FloatingTimer = () => {
  const {
    activeTask,
    focusTask,
    timeLeft,
    isActive,
    phase,
    setFocusTask,
    pauseTimer,
    resumeTimer,
    stopTimer,
    skipBreak,
  } = useTimer();
  const navigate = useNavigate();
  const palette = useBitPalette();

  if (!activeTask) return null;

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;

  const handleOpen = () => {
    if (!focusTask) {
      navigate('/tasks');
      setFocusTask(activeTask);
    }
  };

  const isBreak = phase === 'short-break' || phase === 'long-break';

  const phaseMeta =
    phase === 'short-break'
      ? { color: '#2dd4a0', text: 'text-emerald-400', label: 'Break' }
      : phase === 'long-break'
        ? { color: '#9b7bff', text: 'text-violet-400', label: 'Long Break' }
        : { color: '#4f8dff', text: 'text-blue-400', label: '' };

  const pillInner = (
    <>
      <span
        className={isActive ? 'live-dot' : 'h-2 w-2 rounded-full'}
        style={{
          color: isActive ? phaseMeta.color : palette.muted,
          backgroundColor: isActive ? undefined : palette.muted,
        }}
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={handleOpen}
        className="flex items-center gap-2 min-w-0 cursor-pointer text-left"
        title={activeTask.title}
      >
        <span className="text-xs text-[var(--ink-2)] truncate max-w-[96px] hidden sm:block">
          {activeTask.title}
        </span>
        <span className={`font-mono font-bold text-sm tnum flex items-center gap-1 ${isBreak ? phaseMeta.text : 'text-[var(--ink)]'}`}>
          {phaseMeta.label && (
            <span className="text-[10px] uppercase tracking-wider font-sans opacity-80">{phaseMeta.label} ·</span>
          )}
          <span>
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </span>
      </button>

      {isBreak ? (
        <button
          type="button"
          onClick={skipBreak}
          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--chip-bg)] text-[var(--ink-2)] hover:text-[var(--ink)] transition"
        >
          Skip
        </button>
      ) : (
        <button
          type="button"
          onClick={() => (isActive ? pauseTimer() : resumeTimer())}
          aria-label={isActive ? 'Pause focus timer' : 'Resume focus timer'}
          className="p-1 rounded-full text-[var(--ink-2)] hover:text-[var(--to)] transition"
        >
          <HugeiconsIcon icon={isActive ? PauseIcon : PlayIcon} size={13} strokeWidth={2.2} />
        </button>
      )}

      <button
        type="button"
        onClick={stopTimer}
        aria-label="Stop focus timer"
        className="p-1 rounded-full text-[var(--ink-3)] hover:text-rose-500 dark:hover:text-rose-400 transition"
      >
        <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2.2} />
      </button>
    </>
  );

  if (isActive) {
    return (
      <StarBorder
        as="div"
        theme={palette.theme}
        color={phaseMeta.color}
        trailColor={phaseMeta.color}
        backgroundColor={palette.surface}
        textColor={palette.ink}
        radius={999}
        duration={4.2}
        stars={1}
        glow={0.9}
        hover="brighten"
        className="!inline-flex !items-center !gap-2 !px-3 !py-1.5"
      >
        {pillInner}
      </StarBorder>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1.5 backdrop-blur-md transition-colors">
      {pillInner}
    </div>
  );
};

export default FloatingTimer;
