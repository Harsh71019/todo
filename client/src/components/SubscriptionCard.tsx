import { formatDistanceToNow, format } from 'date-fns';
import { HugeiconsIcon } from '@hugeicons/react';
import { LinkSquare02Icon, Edit02Icon, PauseIcon, PlayIcon } from '@hugeicons/core-free-icons';
import type { Subscription } from '../types/subscription';
import SpotlightCard from './bits/SpotlightCard';
import CountUp from './bits/CountUp';
import { useBitPalette } from '../context/ThemeContext';

interface SubscriptionCardProps {
  subscription: Subscription;
  onEdit: (sub: Subscription) => void;
  onToggle: (id: string) => void;
}

const SubscriptionCard = ({ subscription, onEdit, onToggle }: SubscriptionCardProps) => {
  const palette = useBitPalette();
  const { name, amount, currency, billingCycle, nextBillingDate, category, color, isActive, url } = subscription;

  const cycleLabel = {
    weekly: 'wk',
    monthly: 'mo',
    quarterly: 'qrt',
    yearly: 'yr',
  }[billingCycle];

  const yearlyAmount = {
    weekly: amount * 52,
    monthly: amount * 12,
    quarterly: amount * 4,
    yearly: amount,
  }[billingCycle];

  const currencySymbol = {
    USD: '$',
    INR: '₹',
    EUR: '€',
    GBP: '£',
  }[currency];

  const renewalDate = new Date(nextBillingDate);
  const isOverdue = renewalDate < new Date() && isActive;

  const calculateTotalSpent = () => {
    const start = new Date(subscription.startDate);
    const now = new Date();
    if (start > now) return 0;

    const months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    const daysDiff = Math.floor((now.getTime() - start.getTime()) / 86400000);

    let periods: number;
    switch (subscription.billingCycle) {
      case 'weekly':
        periods = Math.max(1, Math.ceil(daysDiff / 7));
        break;
      case 'monthly':
        periods = Math.max(1, months + 1);
        break;
      case 'quarterly':
        periods = Math.max(1, Math.ceil((months + 1) / 3));
        break;
      case 'yearly':
        periods = Math.max(1, now.getFullYear() - start.getFullYear() + 1);
        break;
      default:
        periods = 1;
    }
    return periods * subscription.amount;
  };

  return (
    <SpotlightCard
      theme={palette.theme}
      spotlightColor={`color-mix(in oklab, ${color} 28%, transparent)`}
      intensity={isActive ? 0.8 : 0.35}
      spotlightSize={300}
      className={`relative !rounded-3xl !p-5 transition-opacity ${!isActive ? 'opacity-60 grayscale-[0.4]' : ''}`}
    >
      <span
        className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />

      <div className="mb-4 flex items-start justify-between gap-2 pl-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-semibold text-[var(--ink)]" title={name}>
              {name}
            </h3>
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${name} website`}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 text-[var(--ink-3)] transition hover:text-[var(--to)]"
              >
                <HugeiconsIcon icon={LinkSquare02Icon} size={13} strokeWidth={2} />
              </a>
            )}
          </div>
          <span className="text-[11px] font-medium text-[var(--ink-3)]">
            {category}
          </span>
        </div>

        <div className="ml-2 shrink-0 text-right">
          <div className="tnum text-lg font-bold text-[var(--ink)]">
            {currencySymbol}
            <CountUp to={amount} decimals={amount % 1 === 0 ? 0 : 2} duration={0.9} separator="," />
            <span className="ml-0.5 text-xs font-normal text-[var(--ink-3)]">/{cycleLabel}</span>
          </div>
          {billingCycle !== 'yearly' && (
            <div className="tnum mt-0.5 text-[11px] text-[var(--ink-3)]">
              {currencySymbol}
              {yearlyAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}/yr
            </div>
          )}
          <div className="tnum mt-0.5 text-[11px] font-medium text-emerald-400">
            Spent {currencySymbol}
            {calculateTotalSpent().toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between pl-2 text-xs">
        <div className="flex flex-col">
          <span className="mb-0.5 text-[var(--ink-3)]">Next Renewal</span>
          <span className={`font-medium ${isOverdue ? 'text-rose-400' : 'text-[var(--ink-2)]'}`}>
            {format(renewalDate, 'MMM d, yyyy')}
          </span>
        </div>
        <div className="flex flex-col text-right">
          <span className="mb-0.5 text-[var(--ink-3)]">Remaining</span>
          <span className={`font-medium ${isOverdue ? 'text-rose-400' : 'text-[var(--site)]'}`}>
            {isOverdue ? 'Overdue' : formatDistanceToNow(renewalDate, { addSuffix: true })}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-[var(--line)] pt-3.5 pl-2">
        <button
          type="button"
          onClick={() => onEdit(subscription)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] py-1.5 text-xs font-medium text-[var(--ink-2)] transition hover:text-[var(--ink)]"
        >
          <HugeiconsIcon icon={Edit02Icon} size={13} strokeWidth={2} />
          Edit
        </button>
        <button
          type="button"
          onClick={() => onToggle(subscription._id)}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-medium transition ${
            isActive
              ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
              : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
          }`}
        >
          <HugeiconsIcon icon={isActive ? PauseIcon : PlayIcon} size={13} strokeWidth={2} />
          {isActive ? 'Pause' : 'Resume'}
        </button>
      </div>
    </SpotlightCard>
  );
};

export default SubscriptionCard;
