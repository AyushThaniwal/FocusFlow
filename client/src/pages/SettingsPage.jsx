import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Field, TextInput } from '../components/ui/Field';
import { Card, PageHeader } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { userApi } from '../services/api';
import { errorMessage } from '../utils/format';

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    dailyGoalMinutes: user?.dailyGoalMinutes || 120,
    weeklyGoalMinutes: user?.weeklyGoalMinutes || 840,
    focusMinutes: user?.preferences?.focusMinutes || 25,
    shortBreakMinutes: user?.preferences?.shortBreakMinutes || 5,
    longBreakMinutes: user?.preferences?.longBreakMinutes || 15,
    longBreakInterval: user?.preferences?.longBreakInterval || 4,
  });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await userApi.update({
        name: profile.name,
        email: profile.email,
        dailyGoalMinutes: Number(profile.dailyGoalMinutes),
        weeklyGoalMinutes: Number(profile.weeklyGoalMinutes),
        preferences: {
          focusMinutes: Number(profile.focusMinutes),
          shortBreakMinutes: Number(profile.shortBreakMinutes),
          longBreakMinutes: Number(profile.longBreakMinutes),
          longBreakInterval: Number(profile.longBreakInterval),
        },
      });
      setUser(response.data.user);
      push({ type: 'success', message: 'Settings saved.' });
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not save settings') });
    } finally {
      setSaving(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    setChanging(true);
    try {
      const response = await userApi.changePassword(password);
      setUser(response.data.user);
      setPassword({ currentPassword: '', newPassword: '' });
      push({ type: 'success', message: 'Password updated. Other sessions were signed out.' });
    } catch (err) {
      push({ type: 'error', message: errorMessage(err, 'Could not change the password') });
    } finally {
      setChanging(false);
    }
  }

  async function onLogout() {
    await logout();
    navigate('/login');
  }

  function bind(key) {
    return {
      value: profile[key],
      onChange: (event) => setProfile((current) => ({ ...current, [key]: event.target.value })),
    };
  }

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile and settings"
        subtitle="Update how you appear, how much you plan to study, and the timer defaults for new sessions."
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold text-slate-900">Profile and goals</h2>
          <form onSubmit={saveProfile} className="mt-4 space-y-4">
            <Field label="Name"><TextInput required minLength={2} {...bind('name')} /></Field>
            <Field label="Email"><TextInput type="email" required {...bind('email')} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Daily goal (minutes)"><TextInput type="number" min="15" max="720" required {...bind('dailyGoalMinutes')} /></Field>
              <Field label="Weekly goal (minutes)"><TextInput type="number" min="30" max="5040" required {...bind('weeklyGoalMinutes')} /></Field>
            </div>
            <h3 className="pt-2 text-sm font-semibold text-slate-900">Default Pomodoro lengths</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Focus minutes"><TextInput type="number" min="1" max="180" required {...bind('focusMinutes')} /></Field>
              <Field label="Short break"><TextInput type="number" min="1" max="60" required {...bind('shortBreakMinutes')} /></Field>
              <Field label="Long break"><TextInput type="number" min="1" max="60" required {...bind('longBreakMinutes')} /></Field>
              <Field label="Focus sessions before a long break"><TextInput type="number" min="2" max="12" required {...bind('longBreakInterval')} /></Field>
            </div>
            <Button type="submit" loading={saving}>Save settings</Button>
          </form>
        </Card>
        <div className="space-y-4">
          <Card>
            <h2 className="text-base font-semibold text-slate-900">Change password</h2>
            <form onSubmit={savePassword} className="mt-4 space-y-4">
              <Field label="Current password">
                <TextInput type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} />
              </Field>
              <Field label="New password" hint="At least 8 characters, with a letter and a number.">
                <TextInput type="password" autoComplete="new-password" required value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} />
              </Field>
              <Button type="submit" loading={changing}>Update password</Button>
            </form>
          </Card>
          <Card>
            <h2 className="text-base font-semibold text-slate-900">Session</h2>
            <p className="mt-1 text-sm text-slate-500">Logging out clears the authentication cookie on this browser.</p>
            <Button className="mt-4" variant="secondary" onClick={onLogout}>Log out</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
