import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useLoginMutation } from '../features/auth/authApi';

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});

export default function Login() {
  const { register, handleSubmit, setError, formState: { errors } } = useForm();
  const [login, { isLoading }] = useLoginMutation();
  const [serverError, setServerError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  async function submit(values) {
    setServerError('');
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        setError(issue.path[0], { type: 'validation', message: issue.message });
      });
      return;
    }
    try {
      await login(parsed.data).unwrap();
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (error) {
      setServerError(error?.data?.error?.message || 'Unable to sign in. Please try again.');
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm" aria-labelledby="login-title">
      <h1 id="login-title" className="text-2xl font-semibold text-slate-900">Sign in</h1>
      {location.state?.registered && (
        <p className="mt-3 text-sm text-emerald-700" role="status">Account created. Sign in to continue.</p>
      )}
      {serverError && <p className="mt-4 text-sm text-red-700" role="alert">{serverError}</p>}
      <form className="mt-6 space-y-4" onSubmit={handleSubmit(submit)} noValidate>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            {...register('email')}
          />
          {errors.email && <p id="email-error" className="mt-1 text-sm text-red-700">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            {...register('password')}
          />
          {errors.password && <p id="password-error" className="mt-1 text-sm text-red-700">{errors.password.message}</p>}
        </div>
        <button type="submit" disabled={isLoading} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60">
          {isLoading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
      <p className="mt-5 text-sm text-slate-600">
        New to CareerPilot? <Link className="font-medium text-sky-700 hover:underline" to="/register">Create an account</Link>
      </p>
    </section>
  );
}
