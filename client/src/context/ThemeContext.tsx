import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const stored = localStorage.getItem('theme');
    return stored === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return { theme: 'dark', isDark: true, toggleTheme: () => {} };
  }
  return ctx;
}

/** Shared React Bits surface colors adapted to the active theme. */
// eslint-disable-next-line react-refresh/only-export-components
export function useBitPalette() {
  const { isDark } = useTheme();
  return isDark
    ? {
        theme: 'dark' as const,
        surface: '#111420',
        surfaceAlt: '#161a29',
        highlight: '#242a40',
        track: 'rgba(255, 255, 255, 0.06)',
        thumb: '#1e2438',
        ink: '#f2f3f7',
        muted: '#8d95ab',
        activeInk: '#ffffff',
        tooltipBg: '#171b2b',
        tooltipInk: '#f2f3f7',
      }
    : {
        theme: 'light' as const,
        surface: '#ffffff',
        surfaceAlt: '#f1f5f9',
        highlight: '#e2e8f0',
        track: 'rgba(15, 23, 42, 0.06)',
        thumb: '#ffffff',
        ink: '#0f172a',
        muted: '#64748b',
        activeInk: '#0f172a',
        tooltipBg: '#0f172a',
        tooltipInk: '#ffffff',
      };
}
