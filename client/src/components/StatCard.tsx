import type { ReactNode } from 'react';
import SpotlightCard from './bits/SpotlightCard';
import GlareHover from './bits/GlareHover';
import CountUp from './bits/CountUp';
import { useBitPalette } from '../context/ThemeContext';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  featured?: boolean;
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

const StatCard = ({ title, value, subtitle, featured = false, color = 'blue' }: StatCardProps) => {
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

  const card = (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={`color-mix(in oklab, ${accent} 30%, transparent)`}
      intensity={featured ? 0.9 : 0.78}
      className="h-full w-full !rounded-3xl !p-5"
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

  if (featured) {
    return (
      <GlareHover
        width="100%"
        height="100%"
        borderRadius="24px"
        glareColor={accent}
        glareOpacity={0.2}
        className="!block !border-0"
      >
        {card}
      </GlareHover>
    );
  }

  return card;
};

export default StatCard;
