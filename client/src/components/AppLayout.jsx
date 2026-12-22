import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, UserRound, FileText } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useState } from 'react';
import { useLogoutMutation } from '../features/auth/authApi';

export default function AppLayout() {
  const { status, user } = useSelector((state) => state.auth);
  const [logout, { isLoading }] = useLogoutMutation();
  const [logoutFailed, setLogoutFailed] = useState(false);

  async function handleLogout() {
    setLogoutFailed(false);
    try {
      await logout().unwrap();
    } catch {
      setLogoutFailed(true);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <NavLink to="/" className="font-semibold text-slate-900">CareerPilot AI</NavLink>
          {status === 'authenticated' ? (
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-600">{user?.name}</span>
              <button type="button" onClick={handleLogout} disabled={isLoading} className="text-sm font-medium text-slate-700 hover:text-slate-950">
                {isLoading ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          ) : (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">Foundation</span>
          )}
        </div>
      </header>
      {logoutFailed && (
        <p role="alert" className="border-b border-red-200 bg-red-50 px-6 py-2 text-center text-sm text-red-700">
          Could not confirm sign out with the server. Your local session has been cleared.
        </p>
      )}
      <div className="mx-auto grid max-w-7xl grid-cols-1 md:grid-cols-[220px_1fr]">
        <aside className="border-r border-slate-200 bg-white px-4 py-6">
          <nav aria-label="Primary navigation" className="space-y-1">
            {status === 'authenticated' && (
              <>
                <NavLink to="/" className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-slate-100 text-slate-950' : 'text-slate-600'}`}>
                  <LayoutDashboard size={16} /> Dashboard
                </NavLink>
                <NavLink to="/profile" className={({ isActive }) => `mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-slate-100 text-slate-950' : 'text-slate-600'}`}>
                  <UserRound size={16} /> Career Profile
                </NavLink>
                <NavLink to="/resumes" className={({ isActive }) => `mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-slate-100 text-slate-950' : 'text-slate-600'}`}>
                  <FileText size={16} /> Resumes
                </NavLink>
              </>
            )}
          </nav>
        </aside>
        <main className="min-h-[calc(100vh-73px)] p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
