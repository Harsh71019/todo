import { useId, useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffIcon, Moon02Icon, Sun02Icon } from '@hugeicons/core-free-icons';
import toast from 'react-hot-toast';
import { signup } from '../services/authApi';
import Aurora from '../components/bits/Aurora';
import ClickSpark from '../components/bits/ClickSpark';
import SpotlightCard from '../components/bits/SpotlightCard';
import BlurText from '../components/bits/BlurText';
import GradientText from '../components/bits/GradientText';
import SpecularButton from '../components/bits/SpecularButton';
import StarBorder from '../components/bits/StarBorder';
import RotatingText from '../components/bits/RotatingText';
import SquishSwitch from '../components/bits/SquishSwitch';
import Magnet from '../components/bits/Magnet';
import { useBitPalette, useTheme } from '../context/ThemeContext';

const SignupPage = () => {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const palette = useBitPalette();
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const hintId = useId();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await signup(name, email, password);
      navigate('/tasks', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg ?? 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ClickSpark sparkColor={['#4f8dff', '#2dd4a0', '#a78bfa']} sparkCount={10} sparkRadius={24} shape="star" className="min-h-screen">
      <div className="relative flex min-h-screen items-center justify-center px-4 py-12 overflow-hidden">
        <div className="absolute right-5 top-5 z-20 flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)] px-2.5 py-1 backdrop-blur-md">
          <HugeiconsIcon
            icon={isDark ? Moon02Icon : Sun02Icon}
            size={13}
            strokeWidth={1.9}
            className="text-[var(--ink-3)]"
          />
          <SquishSwitch
            checked={isDark}
            onChange={toggleTheme}
            ariaLabel="Toggle dark mode"
            width={40}
            height={21}
            trackColor="#cbd5e1"
            trackOnColor="#2dd4a0"
            thumbColor="#ffffff"
            thumbOnColor="#ffffff"
          />
        </div>

        <div className="pointer-events-none fixed inset-0 -z-10 opacity-70" aria-hidden="true">
          <Aurora
            colorStops={['#2b4cff', '#13d1a0', '#7b4dff']}
            amplitude={1}
            blend={0.6}
            speed={0.45}
            lightMode={!isDark}
          />
          <div
            className="absolute inset-0"
            style={{
              background: isDark
                ? 'radial-gradient(circle at 50% 45%, transparent 0%, rgba(6,7,11,0.85) 80%)'
                : 'radial-gradient(circle at 50% 45%, transparent 0%, rgba(246,247,251,0.9) 80%)',
            }}
          />
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <StarBorder
              as="div"
              theme={palette.theme}
              color="#2dd4a0"
              trailColor="#4f8dff"
              backgroundColor={palette.surface}
              textColor={palette.ink}
              radius={999}
              duration={4.5}
              stars={1}
              className="!px-4 !py-1.5"
            >
              <GradientText
                colors={['#9fc2ff', '#5eead4', '#c4b5fd', '#9fc2ff']}
                animationSpeed={6}
                className="text-xs font-semibold tracking-[0.22em] uppercase"
              >
                taskflow.log
              </GradientText>
            </StarBorder>
            <BlurText
              text="Create account"
              animateBy="words"
              direction="top"
              delay={70}
              className="mt-4 justify-center text-4xl font-semibold tracking-tight text-[var(--ink)]"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-sm text-[var(--ink-3)]">
              <span>Built for</span>
              <RotatingText
                texts={['pomodoro sprints', 'focus telemetry', 'clean habits', 'bill tracking']}
                effect="blur"
                rotationInterval={2400}
                mainClassName="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-0.5 font-medium text-[var(--office)] backdrop-blur-sm"
              />
            </div>
          </div>

          <SpotlightCard
            theme={palette.theme}
            spotlightColor="rgba(45, 212, 160, 0.25)"
            intensity={0.85}
            className="!rounded-3xl !p-7 sm:!p-8"
          >
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label htmlFor={nameId} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
                  Full name
                </label>
                <input
                  id={nameId}
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none transition focus:border-[var(--office)]"
                />
              </div>

              <div>
                <label htmlFor={emailId} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
                  Email
                </label>
                <input
                  id={emailId}
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none transition focus:border-[var(--office)]"
                />
              </div>

              <div>
                <label htmlFor={passwordId} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-3)]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id={passwordId}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    aria-describedby={hintId}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-elevated)] px-3.5 py-2.5 pr-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none transition focus:border-[var(--office)]"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--ink-3)] transition hover:text-[var(--ink)]"
                  >
                    <HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} size={17} strokeWidth={1.8} />
                  </button>
                </div>
                <p id={hintId} className="mt-1.5 text-xs text-[var(--ink-3)]">
                  Eight or more characters.
                </p>
              </div>

              <Magnet padding={40} magnetStrength={4} wrapperClassName="mt-1 w-full" innerClassName="w-full">
                <SpecularButton
                  type="submit"
                  disabled={loading}
                  size="md"
                  radius={14}
                  tint="#2dd4a0"
                  tintOpacity={0.25}
                  textColor={palette.ink}
                  lineColor="#34d399"
                  className="w-full font-semibold"
                >
                  {loading ? 'Creating account…' : 'Create account'}
                </SpecularButton>
              </Magnet>
            </form>

            <p className="mt-6 text-center text-sm text-[var(--ink-3)]">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-[var(--office)] hover:underline">
                Sign in
              </Link>
            </p>
          </SpotlightCard>
        </div>
      </div>
    </ClickSpark>
  );
};

export default SignupPage;
