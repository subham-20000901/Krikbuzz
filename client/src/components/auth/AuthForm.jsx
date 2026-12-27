import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Radio, User } from 'lucide-react';
import ErrorBanner from '../common/ErrorBanner';
import { clearAuthError, loginUser, signupUser } from '../../features/auth/authSlice';

export default function AuthForm({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error } = useSelector((state) => state.auth);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const redirectTo = location.state?.from?.pathname || '/';

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const action = isSignup ? signupUser : loginUser;
    const payload = isSignup
      ? form
      : { email: form.email, password: form.password };
    const result = await dispatch(action(payload));
    if (action.fulfilled.match(result)) navigate(redirectTo, { replace: true });
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center py-6 sm:py-12">
      <div className="mb-6 text-center">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-pitch-500 text-navy-950">
          <Radio className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl font-extrabold text-white">
          {isSignup ? 'Join Krikbuzz Live' : 'Welcome back'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          {isSignup
            ? 'Predict every over, chat with fans and climb the leaderboard.'
            : 'Sign in to predict overs and join the live fan chat.'}
        </p>
      </div>

      <div className="kb-card p-6">
        <ErrorBanner message={error} onDismiss={() => dispatch(clearAuthError())} />

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-slate-300">
                Display name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="name"
                  value={form.name}
                  onChange={handleChange('name')}
                  placeholder="Your name"
                  className="kb-input pl-10"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={handleChange('email')}
                placeholder="you@example.com"
                className="kb-input pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={form.password}
                onChange={handleChange('password')}
                placeholder="At least 6 characters"
                className="kb-input pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={status === 'loading'} className="kb-btn-primary w-full">
            {status === 'loading'
              ? 'Please wait...'
              : isSignup
                ? 'Create account'
                : 'Login'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          {isSignup ? 'Already have an account?' : 'New to Krikbuzz?'}{' '}
          <Link
            to={isSignup ? '/login' : '/signup'}
            state={location.state}
            className="font-semibold text-pitch-400 hover:underline"
          >
            {isSignup ? 'Login' : 'Sign up'}
          </Link>
        </p>
      </div>
    </div>
  );
}
