import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

export default function ProtectedRoute() {
  const { status } = useSelector((state) => state.auth);
  const location = useLocation();

  if (status === 'loading') {
    return <p role="status" className="p-6 text-slate-600">Checking your session...</p>;
  }
  if (status === 'error') {
    return (
      <section role="alert" className="p-6 text-slate-700">
        <p>We could not verify your session. Check your connection and reload the page.</p>
      </section>
    );
  }
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
