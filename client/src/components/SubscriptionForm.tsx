import { useState, useId } from 'react';
import { format } from 'date-fns';
import { AxiosError } from 'axios';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Delete02Icon } from '@hugeicons/core-free-icons';
import type { Subscription, SubscriptionInput, Currency, BillingCycle } from '../types/subscription';
import BitDialog from './ui/BitDialog';
import JellyRadio from './bits/JellyRadio';
import GlideSelect from './bits/GlideSelect';
import SpecularButton from './bits/SpecularButton';
import HoldButton from './bits/HoldButton';
import { useBitPalette, useTheme } from '../context/ThemeContext';

interface SubscriptionFormProps {
  subscription?: Subscription | null;
  onSave: (input: SubscriptionInput) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onClose: () => void;
}

const PRESET_COLORS = [
  '#4f8dff',
  '#2dd4a0',
  '#ffb347',
  '#f43f5e',
  '#9b7bff',
  '#ff5fa8',
  '#38bdf8',
  '#737a8c',
];

const CATEGORIES = [
  'Streaming',
  'Dev Tools',
  'Health',
  'Utilities',
  'SaaS',
  'Education',
  'Entertainment',
  'Other',
];

const SubscriptionForm = ({ subscription, onSave, onDelete, onClose }: SubscriptionFormProps) => {
  const titleId = useId();
  const { isDark } = useTheme();
  const palette = useBitPalette();

  const [formData, setFormData] = useState<SubscriptionInput>(() =>
    subscription
      ? {
          name: subscription.name,
          amount: subscription.amount,
          currency: subscription.currency,
          billingCycle: subscription.billingCycle,
          startDate: format(new Date(subscription.startDate), 'yyyy-MM-dd'),
          nextBillingDate: format(new Date(subscription.nextBillingDate), 'yyyy-MM-dd'),
          category: subscription.category,
          color: subscription.color,
          url: subscription.url || '',
          notes: subscription.notes || '',
        }
      : {
          name: '',
          amount: 0,
          currency: 'INR',
          billingCycle: 'monthly',
          startDate: format(new Date(), 'yyyy-MM-dd'),
          nextBillingDate: format(new Date(), 'yyyy-MM-dd'),
          category: 'Streaming',
          color: PRESET_COLORS[0],
          url: '',
          notes: '',
        },
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      if (new Date(`${formData.nextBillingDate}T12:00:00`) < new Date(`${formData.startDate}T12:00:00`)) {
        throw new Error('Renewal date cannot be before start date');
      }
      await onSave(formData);
      onClose();
    } catch (err) {
      const message =
        err instanceof AxiosError
          ? err.response?.data?.error
          : err instanceof Error
            ? err.message
            : 'Failed to save subscription';
      setError(message || 'Failed to save subscription');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHold = async () => {
    if (!subscription || !onDelete) return;
    try {
      setLoading(true);
      await onDelete(subscription._id);
      onClose();
    } catch {
      setError('Failed to delete subscription');
      setLoading(false);
    }
  };

  const today = format(new Date(), 'yyyy-MM-dd');

  return (
    <BitDialog open={true} onClose={onClose} ariaLabelledBy={titleId} maxWidthClass="max-w-lg">
      <div className="flex max-h-[90vh] flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-[var(--line)] px-6 py-5">
          <div>
            <h1 id={titleId} className="text-lg font-semibold text-[var(--ink)]">
              {subscription ? 'Edit Subscription' : 'Add Subscription'}
            </h1>
            <p className="text-xs text-[var(--ink-3)]">Track recurring spend and renewal dates</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription dialog"
            className="grid h-8 w-8 place-items-center rounded-full border border-[var(--line)] bg-[var(--panel-elevated)] text-[var(--ink-3)] hover:text-[var(--ink)]"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-6 custom-scrollbar">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-400">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Service Name
            </label>
            <input
              required
              autoFocus
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--price)]"
              placeholder="Netflix, AWS, Spotify…"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Amount
              </label>
              <input
                required
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3.5 py-2 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--price)]"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Currency
              </span>
              <JellyRadio
                items={['INR', 'USD', 'EUR', 'GBP']}
                value={formData.currency}
                onChange={(v) => setFormData({ ...formData, currency: v as Currency })}
                size="sm"
                chipColor={palette.surfaceAlt}
                activeColor="#ffb347"
                textColor={palette.muted}
                activeTextColor="#06070b"
                ariaLabel="Currency"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Billing Cycle
            </span>
            <JellyRadio
              items={[
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'quarterly', label: 'Quarterly' },
                { value: 'yearly', label: 'Yearly' },
              ]}
              value={formData.billingCycle}
              onChange={(v) => setFormData({ ...formData, billingCycle: v as BillingCycle })}
              size="sm"
              chipColor={palette.surfaceAlt}
              activeColor="#4f8dff"
              textColor={palette.muted}
              activeTextColor="#06070b"
              ariaLabel="Billing cycle"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Start Date
              </label>
              <input
                required
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--price)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Next Renewal
              </label>
              <input
                required
                type="date"
                min={subscription ? undefined : today}
                value={formData.nextBillingDate}
                onChange={(e) => setFormData({ ...formData, nextBillingDate: e.target.value })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--price)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Category
              </span>
              <GlideSelect
                options={CATEGORIES}
                value={formData.category}
                onChange={(v) => setFormData({ ...formData, category: v })}
                surfaceColor={palette.surface}
                highlightColor={palette.highlight}
                textColor={palette.ink}
                accentColor="#ffb347"
                size="md"
                menuWidth={200}
                ariaLabel="Subscription category"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
                Service URL (Optional)
              </label>
              <input
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--price)]"
                placeholder="https://netflix.com"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]">
              Accent Color
            </span>
            <div className="flex flex-wrap gap-2.5">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Select color ${c}`}
                  onClick={() => setFormData({ ...formData, color: c })}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    formData.color === c ? 'scale-110 border-white ring-2 ring-[var(--price)]' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[var(--line)]">
            {subscription && onDelete && (
              <HoldButton
                size="sm"
                radius={14}
                holdTime={900}
                backgroundColor={isDark ? 'rgba(244, 63, 94, 0.14)' : 'rgba(244, 63, 94, 0.1)'}
                fillColor="#f43f5e"
                textColor="#fb7185"
                fillTextColor="#ffffff"
                icon={<HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />}
                doneLabel="Deleted"
                onHold={handleDeleteHold}
              >
                Hold to Delete
              </HoldButton>
            )}
            <SpecularButton
              type="submit"
              disabled={loading}
              size="sm"
              radius={14}
              tint="#ffb347"
              tintOpacity={0.28}
              textColor={palette.ink}
              lineColor="#fbbf24"
              className="ml-auto font-semibold"
            >
              {loading ? 'Saving…' : subscription ? 'Save Changes' : 'Add Subscription'}
            </SpecularButton>
          </div>
        </form>
      </div>
    </BitDialog>
  );
};

export default SubscriptionForm;
