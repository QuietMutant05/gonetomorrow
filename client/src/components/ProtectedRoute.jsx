import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

// Wraps the pages that need a log-in. Outlet is where React Router puts the actual page.
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
