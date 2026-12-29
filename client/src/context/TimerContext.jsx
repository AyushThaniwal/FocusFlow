import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { distractionApi, sessionApi } from '../services/api';
import { errorMessage } from '../utils/format';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const TimerContext = createContext(null);
const saveLocks = new Set();

function preferredSeconds(mode, user) {
  const preferences = user?.preferences || {};
  if (mode === 'short_break') return (preferences.shortBreakMinutes || 5) * 60;
  if (mode === 'long_break') return (preferences.longBreakMinutes || 15) * 60;
  return (preferences.focusMinutes || 25) * 60;
}

function freshTimer(user, mode = 'focus', cycles = 0) {
  const planned = preferredSeconds(mode, user);
  return {
    mode,
    status: 'idle',
    plannedSeconds: planned,
    remainingSeconds: planned,
    endsAt: null,
    runStartedAt: null,
    subject: '',
    taskId: '',
    distractions: [],
    cycles,
    pending: null,
  };
}

function storageKey(userId) {
  return `focusflow.timer.${userId}`;
}

function playChime() {
  try {
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 698;
    gain.gain.value = 0.035;
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.16);
  } catch {
    // Autoplay restrictions can block the chime. The session still completes.
  }
}

export function TimerProvider({ children }) {
  const { user } = useAuth();
  const { push } = useToast();
  const [timer, setTimer] = useState(null);
  const timerRef = useRef(null);
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);

  useEffect(() => {
    if (!user) {
      setTimer(null);
      return;
    }
    const raw = localStorage.getItem(storageKey(user.id));
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.status === 'running' && parsed.endsAt) {
          parsed.remainingSeconds = Math.max(0, Math.round((parsed.endsAt - Date.now()) / 1000));
        }
        setTimer(parsed);
        return;
      } catch {
        localStorage.removeItem(storageKey(user.id));
      }
    }
    setTimer(freshTimer(user));
  }, [user?.id]);

  useEffect(() => {
    if (!user || !timer) return;
    localStorage.setItem(storageKey(user.id), JSON.stringify(timer));
  }, [timer, user]);

  const preferenceKey = [
    user?.preferences?.focusMinutes,
    user?.preferences?.shortBreakMinutes,
    user?.preferences?.longBreakMinutes,
  ].join(':');

  useEffect(() => {
    if (!user) return;
    setTimer((current) => {
      if (!current || current.status !== 'idle' || current.pending || current.custom) return current;
      const next = preferredSeconds(current.mode, user);
      if (next === current.plannedSeconds) return current;
      return { ...current, plannedSeconds: next, remainingSeconds: next };
    });
  }, [preferenceKey, user]);

  async function persist(pending, rating, previous) {
    const account = userRef.current;
    try {
      const response = await sessionApi.create({
        type: pending.type,
        subject: pending.subject,
        task: pending.taskId || null,
        plannedDurationSeconds: pending.plannedDurationSeconds,
        actualDurationSeconds: pending.actualDurationSeconds,
        startedAt: pending.startedAt,
        endedAt: pending.endedAt,
        concentrationRating: pending.type === 'focus' ? rating : null,
      });
      const sessionId = response.data.data.id;
      await Promise.all(pending.distractions.map((item) => distractionApi.create({
        category: item.category,
        description: item.description,
        occurredAt: item.occurredAt,
        session: sessionId,
      })));
      const cycles = pending.type === 'focus' ? (previous.cycles || 0) + 1 : (previous.cycles || 0);
      const interval = account?.preferences?.longBreakInterval || 4;
      const nextMode = pending.type === 'focus'
        ? (cycles % interval === 0 ? 'long_break' : 'short_break')
        : 'focus';
      setTimer({
        ...freshTimer(account, nextMode, cycles),
        subject: previous.subject || '',
        taskId: previous.taskId || '',
      });
      push({
        type: 'success',
        message: pending.type === 'focus' ? 'Focus session saved.' : 'Break saved.',
      });
    } catch (error) {
      saveLocks.delete(`${previous.runStartedAt}:${pending.type}`);
      setTimer((current) => current ? { ...current, pending } : current);
      push({ type: 'error', message: errorMessage(error, 'Could not save the session') });
    }
  }

  function finish(actualSeconds) {
    const current = timerRef.current;
    const account = userRef.current;
    if (!current || !account || current.pending) return;
    const elapsed = Math.max(1, Math.min(actualSeconds, current.plannedSeconds));
    const lock = `${current.runStartedAt}:${current.mode}`;
    if (saveLocks.has(lock)) return;
    saveLocks.add(lock);

    const pending = {
      type: current.mode,
      subject: current.subject?.trim() || '',
      taskId: current.taskId || null,
      plannedDurationSeconds: current.plannedSeconds,
      actualDurationSeconds: elapsed,
      startedAt: new Date(current.runStartedAt || Date.now() - elapsed * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      distractions: current.distractions || [],
    };
    playChime();
    const next = {
      ...current,
      status: 'idle',
      remainingSeconds: 0,
      endsAt: null,
      pending,
    };
    localStorage.setItem(storageKey(account.id), JSON.stringify(next));
    setTimer(next);
    if (current.mode !== 'focus') {
      void persist(pending, null, current);
    }
  }

  useEffect(() => {
    if (!timer || timer.status !== 'running' || !timer.endsAt) return undefined;
    const id = window.setInterval(() => {
      const current = timerRef.current;
      if (!current?.endsAt || current.status !== 'running') return;
      const remaining = Math.max(0, Math.round((current.endsAt - Date.now()) / 1000));
      if (remaining <= 0) {
        finish(current.plannedSeconds);
        return;
      }
      if (remaining !== current.remainingSeconds) {
        setTimer((prev) => (prev ? { ...prev, remainingSeconds: remaining } : prev));
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [timer?.status, timer?.endsAt]);

  useEffect(() => {
    if (timer?.status === 'running' && timer.remainingSeconds <= 0 && !timer.pending) {
      finish(timer.plannedSeconds);
    }
  }, [timer?.status, timer?.remainingSeconds, timer?.pending]);

  const apiValue = useMemo(() => ({
    timer,
    ratingOpen: Boolean(timer?.pending && timer.pending.type === 'focus'),
    setSubject(subject) {
      setTimer((current) => (current && current.status === 'idle' && !current.pending ? { ...current, subject } : current));
    },
    setTaskId(taskId, subject) {
      setTimer((current) => {
        if (!current || current.status !== 'idle' || current.pending) return current;
        return {
          ...current,
          taskId,
          subject: subject || current.subject,
        };
      });
    },
    setMode(mode) {
      setTimer((current) => {
        if (!current || current.status !== 'idle' || current.pending) return current;
        const planned = preferredSeconds(mode, userRef.current);
        return {
          ...current,
          mode,
          plannedSeconds: planned,
          remainingSeconds: planned,
          endsAt: null,
          runStartedAt: null,
          distractions: [],
          custom: false,
        };
      });
    },
    setCustomMinutes(minutes) {
      const seconds = Math.round(Number(minutes) * 60);
      if (!Number.isFinite(seconds) || seconds < 60 || seconds > 10800) return;
      setTimer((current) => {
        if (!current || current.status !== 'idle' || current.pending) return current;
        return { ...current, custom: true, plannedSeconds: seconds, remainingSeconds: seconds };
      });
    },
    start() {
      setTimer((current) => {
        if (!current || current.status === 'running' || current.pending) return current;
        const remaining = current.remainingSeconds > 0 ? current.remainingSeconds : current.plannedSeconds;
        return {
          ...current,
          status: 'running',
          remainingSeconds: remaining,
          plannedSeconds: current.plannedSeconds,
          endsAt: Date.now() + remaining * 1000,
          runStartedAt: current.runStartedAt || Date.now(),
        };
      });
    },
    pause() {
      setTimer((current) => {
        if (!current || current.status !== 'running' || !current.endsAt) return current;
        return {
          ...current,
          status: 'paused',
          remainingSeconds: Math.max(1, Math.round((current.endsAt - Date.now()) / 1000)),
          endsAt: null,
        };
      });
    },
    reset() {
      setTimer((current) => {
        if (!current || current.pending) return current;
        return {
          ...freshTimer(userRef.current, current.mode, current.cycles),
          subject: current.subject,
          taskId: current.taskId,
          plannedSeconds: current.plannedSeconds,
          remainingSeconds: current.plannedSeconds,
        };
      });
    },
    finishEarly() {
      const current = timerRef.current;
      if (!current || current.status === 'idle') return;
      const remaining = current.status === 'running' && current.endsAt
        ? Math.max(0, Math.round((current.endsAt - Date.now()) / 1000))
        : current.remainingSeconds;
      const elapsed = current.plannedSeconds - remaining;
      if (elapsed < 60) {
        push({ type: 'info', message: 'Keep going for at least a minute before saving a partial session.' });
        return;
      }
      finish(elapsed);
    },
    addDistraction(category) {
      setTimer((current) => {
        if (!current || (current.status !== 'running' && current.status !== 'paused')) return current;
        return {
          ...current,
          distractions: [
            ...current.distractions,
            { category, description: '', occurredAt: new Date().toISOString() },
          ],
        };
      });
    },
    removeDistraction(index) {
      setTimer((current) => {
        if (!current) return current;
        return { ...current, distractions: current.distractions.filter((_, itemIndex) => itemIndex !== index) };
      });
    },
    updateDistraction(index, description) {
      setTimer((current) => {
        if (!current) return current;
        return {
          ...current,
          distractions: current.distractions.map((item, itemIndex) => (
            itemIndex === index ? { ...item, description } : item
          )),
        };
      });
    },
    submitRating(rating) {
      const current = timerRef.current;
      if (!current?.pending) return;
      void persist(current.pending, rating, current);
    },
    skipRating() {
      const current = timerRef.current;
      if (!current?.pending) return;
      void persist(current.pending, null, current);
    },
  }), [timer, push]);

  return (
    <TimerContext.Provider value={apiValue}>
      {children}
      {timer?.pending?.type === 'focus' && (
        <RatingDialog onRate={apiValue.submitRating} onSkip={apiValue.skipRating} />
      )}
    </TimerContext.Provider>
  );
}

function RatingDialog({ onRate, onSkip }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-slate-900/45" />
      <div role="dialog" aria-modal="true" aria-labelledby="rating-title" className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Session complete</p>
        <h2 id="rating-title" className="mt-2 text-xl font-semibold text-slate-900">How concentrated did that feel?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          This is your own rating, used in the focus score. It is not a clinical attention test.
        </p>
        <div className="mt-5 grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              onClick={() => onRate(value)}
              className="rounded-2xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              {value}
            </button>
          ))}
        </div>
        <button onClick={onSkip} className="mt-4 text-sm font-medium text-slate-500 hover:text-slate-800">
          Skip rating and save
        </button>
      </div>
    </div>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) throw new Error('useTimer must be used within TimerProvider');
  return context;
}
