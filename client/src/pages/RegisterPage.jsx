import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { Button } from '../components/ui/Button';
import { Field, TextInput } from '../components/ui/Field';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../utils/format';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err, 'Could not create the account'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Create your workspace" subtitle="Your sessions and tasks stay private to your account.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name">
          <TextInput name="name" required minLength={2} value={form.name} onChange={update} />
        </Field>
        <Field label="Email">
          <TextInput name="email" type="email" autoComplete="email" required value={form.email} onChange={update} />
        </Field>
        <Field label="Password" hint="At least 8 characters, with a letter and a number.">
          <TextInput name="password" type="password" autoComplete="new-password" required value={form.password} onChange={update} />
        </Field>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>
      <p className="mt-6 text-sm text-slate-500">
        Already have an account? <Link className="font-semibold text-indigo-600" to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}
