import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Compass } from 'lucide-react';

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <NavLink to="/" className="font-semibold text-slate-900">CareerPilot AI</NavLink>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">Foundation</span>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl grid-cols-1 md:grid-cols-[220px_1fr]">
        <aside className="border-r border-slate-200 bg-white px-4 py-6">
          <nav aria-label="Primary navigation" className="space-y-1">
            <NavLink to="/" className={({ isActive }) => `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-slate-100 text-slate-950' : 'text-slate-600'}`}>
              <LayoutDashboard size={16} /> Dashboard
            </NavLink>
            <span className="flex items-center gap-2 px-3 py-2 text-sm text-slate-400">
              <Compass size={16} /> Career tools
            </span>
          </nav>
        </aside>
        <main className="min-h-[calc(100vh-73px)] p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
