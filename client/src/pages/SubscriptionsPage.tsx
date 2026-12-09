import { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon, CreditCardIcon } from '@hugeicons/core-free-icons';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { useBitPalette } from '../context/ThemeContext';
import SubscriptionCard from '../components/SubscriptionCard';
import SubscriptionForm from '../components/SubscriptionForm';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import SpotlightCard from '../components/bits/SpotlightCard';
import CountUp from '../components/bits/CountUp';
import RubberSegment from '../components/bits/RubberSegment';
import SpecularButton from '../components/bits/SpecularButton';
import type { Subscription, SubscriptionInput } from '../types/subscription';

const SubscriptionsPage = () => {
  const {
    subscriptions,
    loading,
    error,
    stats,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    toggleActive,
  } = useSubscriptions();

  const palette = useBitPalette();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'paused'>('all');

  const handleEdit = (sub: Subscription) => {
    setEditingSub(sub);
    setIsFormOpen(true);
  };

  const handleSave = async (input: SubscriptionInput) => {
    if (editingSub) {
      await updateSubscription(editingSub._id, input);
    } else {
      await addSubscription(input);
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingSub(null);
  };

  const filteredSubs = subscriptions.filter((s) => {
    if (filter === 'active') return s.isActive;
    if (filter === 'paused') return !s.isActive;
    return true;
  });

  if (loading && subscriptions.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <SpotlightCard key={i} theme={palette.theme} className="!h-32 !rounded-3xl animate-pulse" />
        ))}
      </div>
    );
  }

  const CURRENCY_SYMBOLS: Record<string, string> = { USD: '$', INR: '₹', EUR: '€', GBP: '£' };
  const sym = CURRENCY_SYMBOLS[stats.currency] ?? '';

  return (
    <div>
      <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <BlurText
            text="Subscriptions"
            animateBy="words"
            direction="top"
            delay={70}
            className="text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl"
          />
          <div className="mt-3 flex items-center gap-3">
            <span className="live-dot text-[var(--price)]" aria-hidden="true" />
            <ShinyText
              text={`${stats.activeCount} active · ${stats.dueThisMonth} due this month`}
              speed={3}
              color={palette.muted}
              shineColor={palette.ink}
              className="text-base font-medium"
            />
          </div>
        </div>

        <SpecularButton
          size="sm"
          radius={14}
          tint="#ffb347"
          tintOpacity={0.28}
          textColor={palette.ink}
          lineColor="#fbbf24"
          onClick={() => setIsFormOpen(true)}
          className="font-semibold"
        >
          <HugeiconsIcon icon={PlusSignIcon} size={16} strokeWidth={2.2} />
          Add Subscription
        </SpecularButton>
      </header>

      {/* Summary Tiles */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SpotlightCard theme={palette.theme} spotlightColor="rgba(255, 179, 71, 0.25)" intensity={0.8} className="!rounded-3xl !p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
            <span className="h-2 w-2 rounded-full bg-[var(--price)]" />
            Monthly Spend
          </div>
          <div className="tnum mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)]">
            <CountUp to={stats.monthlySpend} decimals={2} prefix={sym} separator="," duration={1.1} />
          </div>
          {stats.mixedCurrencies && <p className="mt-2 text-xs text-[var(--ink-3)]">Mixed currencies — dominant shown</p>}
        </SpotlightCard>

        <SpotlightCard theme={palette.theme} spotlightColor="rgba(45, 212, 160, 0.25)" intensity={0.8} className="!rounded-3xl !p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
            <span className="h-2 w-2 rounded-full bg-[var(--office)]" />
            Yearly Spend
          </div>
          <div className="tnum mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)]">
            <CountUp to={stats.yearlySpend} decimals={0} prefix={sym} separator="," duration={1.2} />
          </div>
        </SpotlightCard>

        <SpotlightCard theme={palette.theme} spotlightColor="rgba(255, 95, 168, 0.25)" intensity={0.8} className="!rounded-3xl !p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
            <span className="h-2 w-2 rounded-full bg-[var(--up)]" />
            Due This Month
          </div>
          <div className="tnum mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)]">
            <CountUp to={stats.dueThisMonth} duration={0.9} />
            <span className="ml-2 text-sm font-medium text-[var(--ink-3)]">renewals</span>
          </div>
        </SpotlightCard>
      </div>

      <div className="mb-6">
        <RubberSegment
          items={[
            { value: 'all', label: `All (${subscriptions.length})` },
            { value: 'active', label: `Active (${stats.activeCount})` },
            { value: 'paused', label: `Paused (${stats.pausedCount})` },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as 'all' | 'active' | 'paused')}
          size="md"
          trackColor={palette.track}
          thumbColor={palette.thumb}
          textColor={palette.muted}
          activeTextColor={palette.activeInk}
          aria-label="Filter subscriptions"
        />
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400">
          {error}
        </div>
      )}

      {filteredSubs.length === 0 ? (
        <SpotlightCard theme={palette.theme} className="flex flex-col items-center justify-center !rounded-3xl !py-16 text-center">
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-500/15 text-amber-400">
            <HugeiconsIcon icon={CreditCardIcon} size={26} strokeWidth={1.8} />
          </div>
          <h3 className="text-lg font-semibold text-[var(--ink)]">No subscriptions found</h3>
          <p className="mt-1 max-w-xs text-sm text-[var(--ink-3)]">
            {filter !== 'all'
              ? `You don't have any ${filter} subscriptions.`
              : 'Start tracking recurring bills by adding your first subscription.'}
          </p>
        </SpotlightCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSubs.map((sub) => (
            <SubscriptionCard key={sub._id} subscription={sub} onEdit={handleEdit} onToggle={toggleActive} />
          ))}
        </div>
      )}

      {isFormOpen && (
        <SubscriptionForm
          key={editingSub?._id ?? 'new'}
          subscription={editingSub}
          onSave={handleSave}
          onDelete={deleteSubscription}
          onClose={handleCloseForm}
        />
      )}
    </div>
  );
};

export default SubscriptionsPage;
