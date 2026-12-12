import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';

export default function GuestOnlyRoute() {
  const { status } = useSelector((state) => state.auth);
  if (status === 'loading') {
    return <p role="status" className="p-6 text-slate-600">Checking your session...</p>;
  }
  if (status === 'error') {
    return <p role="alert" className="p-6 text-slate-700">We could not verify your session. Reload the page.</p>;
  }
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
