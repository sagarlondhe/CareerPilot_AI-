import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useRegisterMutation } from '../features/auth/authApi';

const registrationSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').max(254),
  password: z.string().min(12, 'Use at least 12 characters').max(128)
});

export default function Register() {
  const { register, handleSubmit, setError, formState: { errors } } = useForm();
  const [createAccount, { isLoading }] = useRegisterMutation();
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();

  async function submit(values) {
    setServerError('');
    const parsed = registrationSchema.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        setError(issue.path[0], { type: 'validation', message: issue.message });
      });
      return;
    }
    try {
      await createAccount(parsed.data).unwrap();
      navigate('/login', { replace: true, state: { registered: true } });
    } catch (error) {
      setServerError(error?.data?.error?.message || 'Unable to create your account. Please try again.');
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm" aria-labelledby="register-title">
      <h1 id="register-title" className="text-2xl font-semibold text-slate-900">Create your account</h1>
      {serverError && <p className="mt-4 text-sm text-red-700" role="alert">{serverError}</p>}
      <form className="mt-6 space-y-4" onSubmit={handleSubmit(submit)} noValidate>
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium text-slate-700">Name</label>
          <input id="name" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} className="w-full rounded-md border border-slate-300 px-3 py-2" {...register('name')} />
          {errors.name && <p id="name-error" className="mt-1 text-sm text-red-700">{errors.name.message}</p>}
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input id="email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} className="w-full rounded-md border border-slate-300 px-3 py-2" {...register('email')} />
          {errors.email && <p id="email-error" className="mt-1 text-sm text-red-700">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input id="password" type="password" autoComplete="new-password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined} className="w-full rounded-md border border-slate-300 px-3 py-2" {...register('password')} />
          <p className="mt-1 text-xs text-slate-500">Use 12-128 characters.</p>
          {errors.password && <p id="password-error" className="mt-1 text-sm text-red-700">{errors.password.message}</p>}
        </div>
        <button type="submit" disabled={isLoading} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60">
          {isLoading ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <p className="mt-5 text-sm text-slate-600">
        Already registered? <Link className="font-medium text-sky-700 hover:underline" to="/login">Sign in</Link>
      </p>
    </section>
  );
}
