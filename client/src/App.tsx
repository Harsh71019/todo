import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'react-hot-toast';
import { TimerProvider } from './context/TimerContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import AppShell from './components/shell/AppShell';
import ProtectedRoute from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import LatticeLoader from './components/bits/LatticeLoader';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const TasksPage = lazy(() => import('./pages/TasksPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TagsPage = lazy(() => import('./pages/TagsPage'));
const ArchivePage = lazy(() => import('./pages/ArchivePage'));
const CompletedPage = lazy(() => import('./pages/CompletedPage'));
const TrashPage = lazy(() => import('./pages/TrashPage'));
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage'));
const DebugSentryPage = lazy(() => import('./pages/DebugSentryPage'));

function RouteFallback() {
  return (
    <div className="flex min-h-[42vh] items-center justify-center">
      <LatticeLoader
        label="Loading view"
        pattern="ripple"
        grid={3}
        shape="round"
        color="var(--to)"
        cellSize={5}
        gap={3}
        glow
        showTimer={false}
        className="text-xs font-medium text-[var(--ink-3)]"
      />
    </div>
  );
}

function AppRoutes() {
  const { isDark } = useTheme();

  return (
    <TimerProvider>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: isDark
            ? {
                background: 'rgba(16, 18, 26, 0.92)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#f2f3f7',
                borderRadius: '14px',
                backdropFilter: 'blur(16px)',
              }
            : {
                background: '#0f172a',
                color: '#ffffff',
                borderRadius: '14px',
              },
        }}
      />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/debug-sentry" element={<DebugSentryPage />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppShell>
                  <ErrorBoundary>
                    <Suspense fallback={<RouteFallback />}>
                      <Routes>
                        <Route path="/" element={<Navigate to="/tasks" replace />} />
                        <Route path="/tasks" element={<TasksPage />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/tags" element={<TagsPage />} />
                        <Route path="/archive" element={<ArchivePage />} />
                        <Route path="/completed" element={<CompletedPage />} />
                        <Route path="/subscriptions" element={<SubscriptionsPage />} />
                        <Route path="/trash" element={<TrashPage />} />
                      </Routes>
                    </Suspense>
                  </ErrorBoundary>
                </AppShell>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Suspense>
    </TimerProvider>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
