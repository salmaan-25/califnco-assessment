import { useState, type FormEvent } from 'react';
import { AlertCircle, Droplets, Lock } from 'lucide-react';
import { signInAdmin } from '../services/firebase/auth';
import { isFirebaseConfigured } from '../services/firebase/config';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { setUser, error: authError, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const displayError = formError ?? authError;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearError();

    if (!isFirebaseConfigured) {
      setFormError('Firebase environment variables are missing. Add them to admin/.env and restart.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signInAdmin(email, password);
      setUser(profile);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-white to-cyan-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-sky-900/5">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-md shadow-sky-600/20">
            <Droplets className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Califnco Admin</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in with an authorized Admin account to manage live orders, dealers, and service desk.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Firebase not configured yet</p>
              <p className="mt-0.5">
                Copy <code className="rounded bg-amber-100 px-1">admin/.env.example</code> to{' '}
                <code className="rounded bg-amber-100 px-1">admin/.env</code> with your Firebase Web
                Config.
              </p>
            </div>
          </div>
        )}

        {displayError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Admin Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@califnco.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Verifying Admin Role...' : 'Sign In to Console'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Admin accounts are provisioned securely in Firebase. Public admin signup is disabled.
        </p>
      </div>
    </div>
  );
}
