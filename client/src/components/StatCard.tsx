import type { ReactNode } from 'react';
import SpotlightCard from './bits/SpotlightCard';
import CountUp from './bits/CountUp';
import { useBitPalette } from '../context/ThemeContext';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  color?: 'blue' | 'emerald' | 'amber' | 'red' | 'indigo' | 'purple';
}

const ACCENTS = {
  blue: '#4f8dff',
  emerald: '#2dd4a0',
  amber: '#ffb347',
  red: '#f43f5e',
  indigo: '#818cf8',
  purple: '#9b7bff',
} as const;

const StatCard = ({ title, value, subtitle, color = 'blue' }: StatCardProps) => {
  const palette = useBitPalette();
  const accent = ACCENTS[color];

  const renderValue = () => {
    if (typeof value === 'number') {
      return <CountUp to={value} duration={1.1} />;
    }
    const match = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(String(value).trim());
    if (match) {
      const num = parseFloat(match[1]);
      const suffix = match[2];
      const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0;
      return (
        <>
          <CountUp to={num} decimals={decimals} duration={1.1} />
          {suffix && <span className="ml-1 text-[0.58em] font-normal text-[var(--ink-3)]">{suffix.trim()}</span>}
        </>
      );
    }
    return value;
  };

  return (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={`color-mix(in oklab, ${accent} 30%, transparent)`}
      intensity={0.8}
      className="!rounded-3xl !p-5"
    >
      <div className="flex items-center gap-2 text-sm text-[var(--ink-3)]">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
        <span>{title}</span>
      </div>
      <div className="tnum mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)]">
        {renderValue()}
      </div>
      {subtitle && <div className="mt-2 text-xs text-[var(--ink-3)]">{subtitle}</div>}
    </SpotlightCard>
  );
};

export default StatCard;
