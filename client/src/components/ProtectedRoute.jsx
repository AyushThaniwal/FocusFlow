import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <ScreenLoading />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <ScreenLoading />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}

function ScreenLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F6FB]">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
    </div>
  );
}
