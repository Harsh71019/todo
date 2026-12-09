import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import DecryptedText from './bits/DecryptedText';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isPending } = useAuth();

  if (isPending) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--bg)] text-[var(--ink)]">
        <span className="live-dot text-[var(--to)]" />
        <DecryptedText
          text="Authenticating session…"
          animateOn="view"
          speed={40}
          className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--ink-3)]"
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
