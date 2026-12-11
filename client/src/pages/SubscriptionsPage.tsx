import { useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlusSignIcon, CreditCardIcon, Search01Icon } from '@hugeicons/core-free-icons';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { useBitPalette } from '../context/ThemeContext';
import SubscriptionCard from '../components/SubscriptionCard';
import SubscriptionForm from '../components/SubscriptionForm';
import BlurText from '../components/bits/BlurText';
import ShinyText from '../components/bits/ShinyText';
import SpotlightCard from '../components/bits/SpotlightCard';
import GlareHover from '../components/bits/GlareHover';
import CountUp from '../components/bits/CountUp';
import RubberSegment from '../components/bits/RubberSegment';
import GlideSelect from '../components/bits/GlideSelect';
import SpecularButton from '../components/bits/SpecularButton';
import Magnet from '../components/bits/Magnet';
import PixelCard from '../components/bits/PixelCard';
import LatticeLoader from '../components/bits/LatticeLoader';
import type { Subscription, SubscriptionInput } from '../types/subscription';

const MONTHLY_FACTOR: Record<Subscription['billingCycle'], number> = {
  weekly: 52 / 12,
  monthly: 1,
  quarterly: 1 / 3,
  yearly: 1 / 12,
};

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
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'renewal' | 'cost' | 'name'>('renewal');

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

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { category: string; monthly: number; color: string }>();
    subscriptions
      .filter((s) => s.isActive)
      .forEach((s) => {
        const monthly = s.amount * MONTHLY_FACTOR[s.billingCycle];
        const prev = map.get(s.category);
        if (prev) {
          prev.monthly += monthly;
        } else {
          map.set(s.category, { category: s.category, monthly, color: s.color || '#ffb347' });
        }
      });
    const list = Array.from(map.values()).sort((a, b) => b.monthly - a.monthly);
    const total = list.reduce((acc, item) => acc + item.monthly, 0);
    return { list, total };
  }, [subscriptions]);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions
      .filter((s) => {
        if (filter === 'active' && !s.isActive) return false;
        if (filter === 'paused' && s.isActive) return false;
        if (q && !s.name.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'cost') {
          return b.amount * MONTHLY_FACTOR[b.billingCycle] - a.amount * MONTHLY_FACTOR[a.billingCycle];
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        return new Date(a.nextBillingDate).getTime() - new Date(b.nextBillingDate).getTime();
      });
  }, [subscriptions, filter, search, sortBy]);

  if (loading && subscriptions.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-center py-4">
          <LatticeLoader
            label="Loading subscriptions"
            pattern="sweep"
            grid={4}
            shape="round"
            color="var(--price)"
            cellSize={4}
            gap={2}
            showTimer={false}
            className="text-xs font-medium text-[var(--ink-3)]"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <SpotlightCard key={i} theme={palette.theme} className="!h-32 !rounded-3xl animate-pulse" />
          ))}
        </div>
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

        <Magnet padding={36} magnetStrength={4}>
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
        </Magnet>
      </header>

      {/* Summary Tiles */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <GlareHover width="100%" height="auto" borderRadius="24px" glareColor="#ffb347" glareOpacity={0.18} className="!block !border-0">
          <SpotlightCard theme={palette.theme} spotlightColor="rgba(255, 179, 71, 0.25)" intensity={0.85} className="w-full !rounded-3xl !p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-3)]">
              <span className="h-2 w-2 rounded-full bg-[var(--price)]" />
              Monthly Spend
            </div>
            <div className="tnum mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)]">
              <CountUp to={stats.monthlySpend} decimals={2} prefix={sym} separator="," duration={1.1} />
            </div>
            {stats.mixedCurrencies && <p className="mt-2 text-xs text-[var(--ink-3)]">Mixed currencies — dominant shown</p>}
          </SpotlightCard>
        </GlareHover>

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

      {/* Category Spend Proportion Bar */}
      {categoryBreakdown.total > 0 && (
        <SpotlightCard theme={palette.theme} spotlightColor="rgba(255, 179, 71, 0.14)" className="mb-6 !rounded-3xl !p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Active Spend by Category
            </span>
            <span className="tnum font-mono text-xs text-[var(--ink-3)]">
              {categoryBreakdown.list.length} {categoryBreakdown.list.length === 1 ? 'category' : 'categories'}
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--track-bg)]">
            {categoryBreakdown.list.map((item) => {
              const pct = (item.monthly / categoryBreakdown.total) * 100;
              return (
                <div
                  key={item.category}
                  style={{ width: `${pct}%`, backgroundColor: item.color }}
                  title={`${item.category}: ${sym}${Math.round(item.monthly)}/mo (${Math.round(pct)}%)`}
                  className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                />
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
            {categoryBreakdown.list.map((item) => {
              const pct = Math.round((item.monthly / categoryBreakdown.total) * 100);
              return (
                <span key={item.category} className="tnum inline-flex items-center gap-1.5 text-[var(--ink-2)]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span>{item.category}</span>
                  <span className="font-mono text-[var(--ink-3)]">{pct}%</span>
                </span>
              );
            })}
          </div>
        </SpotlightCard>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <SpotlightCard
        theme={palette.theme}
        spotlightColor="rgba(255, 179, 71, 0.16)"
        intensity={0.6}
        className="mb-6 !rounded-2xl !p-3 !overflow-visible z-20"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <search className="flex flex-1 items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 focus-within:border-[var(--price)]">
            <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
            <input
              type="search"
              aria-label="Search subscriptions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscriptions or category…"
              className="w-full border-none bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
            />
          </search>

          <div className="flex flex-wrap items-center gap-2.5">
            <RubberSegment
              items={[
                { value: 'all', label: `All (${subscriptions.length})` },
                { value: 'active', label: `Active (${stats.activeCount})` },
                { value: 'paused', label: `Paused (${stats.pausedCount})` },
              ]}
              value={filter}
              onChange={(v) => setFilter(v as 'all' | 'active' | 'paused')}
              size="sm"
              trackColor={palette.track}
              thumbColor={palette.thumb}
              textColor={palette.muted}
              activeTextColor={palette.activeInk}
              aria-label="Filter subscriptions"
            />

            <GlideSelect
              options={[
                { value: 'renewal', label: 'Next Renewal' },
                { value: 'cost', label: 'Highest Cost' },
                { value: 'name', label: 'Name (A–Z)' },
              ]}
              value={sortBy}
              onChange={(v) => setSortBy(v as 'renewal' | 'cost' | 'name')}
              surfaceColor={palette.surface}
              highlightColor={palette.highlight}
              textColor={palette.ink}
              accentColor="#ffb347"
              size="sm"
              menuWidth={155}
              align="right"
              ariaLabel="Sort subscriptions"
            />
          </div>
        </div>
      </SpotlightCard>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {filteredSubs.length === 0 ? (
        <PixelCard
          variant="yellow"
          theme={palette.theme}
          radius={24}
          trigger="hover"
          intro
          noFocus
          className="mx-auto mt-6 !h-auto !w-full !max-w-xl !min-h-[240px] !p-8 text-center"
        >
          <div className="flex flex-col items-center justify-center">
            <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <HugeiconsIcon icon={CreditCardIcon} size={26} strokeWidth={1.8} />
            </div>
            <h3 className="text-lg font-semibold text-[var(--ink)]">No subscriptions found</h3>
            <p className="mt-1 max-w-xs text-sm text-[var(--ink-3)]">
              {search
                ? 'No subscriptions matched your search.'
                : filter !== 'all'
                  ? `You don't have any ${filter} subscriptions.`
                  : 'Start tracking recurring bills by adding your first subscription.'}
            </p>
          </div>
        </PixelCard>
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
