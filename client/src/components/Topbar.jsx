import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Settings, Timer } from 'lucide-react';
import { taskApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTimer } from '../context/TimerContext';
import { formatClock, formatDateTime } from '../utils/format';
import { cn } from '../utils/cn';

const titles = {
  '/': 'Dashboard',
  '/timer': 'Study Timer',
  '/tasks': 'Tasks',
  '/distractions': 'Distractions',
  '/analytics': 'Analytics',
  '/history': 'History',
  '/settings': 'Settings',
};

export function Topbar({ onMenu }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { timer } = useTimer();
  const [notesOpen, setNotesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [items, setItems] = useState([]);
  const notesRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    let active = true;
    taskApi.list({ active: 'true' })
      .then((response) => {
        if (!active) return;
        const soon = response.data.data.filter((task) => {
          if (!task.deadline) return false;
          return new Date(task.deadline).getTime() - Date.now() <= 48 * 3600000;
        }).slice(0, 5);
        setItems(soon);
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    function onPointer(event) {
      if (notesRef.current && !notesRef.current.contains(event.target)) setNotesOpen(false);
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const running = timer?.status === 'running' || timer?.status === 'paused';

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-[#F4F6FB]/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button className="rounded-xl p-2 text-slate-600 hover:bg-white lg:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu size={18} />
        </button>
        <div>
          <p className="text-sm font-semibold text-slate-900">{titles[pathname] || 'FocusFlow'}</p>
          <p className="hidden text-xs text-slate-500 sm:block">Your study workspace</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {running ? (
          <Link to="/timer" className="hidden items-center gap-2 rounded-full bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-white sm:inline-flex">
            <Timer size={14} />
            {timer.status === 'paused' ? 'Paused' : 'Live'} {formatClock(timer.remainingSeconds)}
          </Link>
        ) : null}
        <div className="relative" ref={notesRef}>
          <button
            className="relative rounded-xl p-2 text-slate-600 hover:bg-white"
            onClick={() => setNotesOpen((open) => !open)}
            aria-label="Open notifications"
          >
            <Bell size={18} />
            {items.length > 0 ? <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" /> : null}
          </button>
          {notesOpen ? (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-card">
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Deadlines</p>
              {items.length === 0 ? (
                <p className="px-2 py-4 text-sm text-slate-500">You’re caught up. No tasks due in the next two days.</p>
              ) : items.map((task) => (
                <Link key={task.id} to="/tasks" onClick={() => setNotesOpen(false)} className="block rounded-xl px-2 py-2 hover:bg-slate-50">
                  <p className="text-sm font-medium text-slate-800">{task.title}</p>
                  <p className={cn('text-xs', new Date(task.deadline) < new Date() ? 'text-rose-600' : 'text-slate-500')}>
                    {new Date(task.deadline) < new Date() ? 'Overdue' : 'Due'} {formatDateTime(task.deadline)}
                  </p>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
        <div className="relative" ref={menuRef}>
          <button className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2" onClick={() => setMenuOpen((open) => !open)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
              {user?.name?.slice(0, 1).toUpperCase()}
            </span>
            <ChevronDown size={14} className="text-slate-500" />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-card">
              <div className="px-2 py-2">
                <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              <Link to="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm text-slate-700 hover:bg-slate-50">
                <Settings size={16} /> Settings
              </Link>
              <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm text-slate-700 hover:bg-slate-50">
                <LogOut size={16} /> Log out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
