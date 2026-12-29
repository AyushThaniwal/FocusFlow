import { NavLink } from 'react-router-dom';
import { BarChart3, History, LayoutDashboard, ListTodo, Settings, Timer, X, Zap } from 'lucide-react';
import { cn } from '../utils/cn';
import { useTimer } from '../context/TimerContext';
import { formatClock } from '../utils/format';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/timer', label: 'Study Timer', icon: Timer },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/distractions', label: 'Distractions', icon: Zap },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ open, onClose }) {
  const { timer } = useTimer();
  const running = timer?.status === 'running';

  return (
    <>
      {open ? <button className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" aria-label="Close menu" onClick={onClose} /> : null}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#0B1220] text-slate-300 transition duration-200 lg:static lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-200">
              <Timer size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">FocusFlow</p>
              <p className="text-xs text-slate-400">Study, calmly</p>
            </div>
          </div>
          <button className="rounded-lg p-1 text-slate-400 lg:hidden" onClick={onClose} aria-label="Close sidebar">
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={onClose}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition',
                  isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                )}
              >
                <Icon size={18} />
                {link.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Timer</p>
            <p className="mt-1 text-sm font-medium text-white">
              {running ? `Running ${formatClock(timer.remainingSeconds)}` : 'Ready when you are'}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
