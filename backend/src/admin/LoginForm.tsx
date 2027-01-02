'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CLUB } from '@/brand';
import { problemWith } from '@/shared/validate';
import { api, type ApiError } from './api';

export function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wrong, setWrong] = useState<{ email?: string | null; password?: string | null }>({});
  const [visible, setVisible] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { email, password } = event.currentTarget.elements as unknown as Record<'email' | 'password', HTMLInputElement>;
    const values = { email: email.value.trim(), password: password.value };
    const found = { email: values.email ? problemWith(email) : 'Please fill in your email.', password: values.password ? null : 'Please fill in your password.' };
    setWrong(found);
    if (found.email || found.password) return (found.email ? email : password).focus();
    setBusy(true);
    setError(null);
    try {
      await api('POST', '/login', values);
      // A new page load, so nothing of an earlier login is left.
      location.assign('/admin');
    } catch (e) {
      const problem = e as ApiError;
      setError(problem.fields?.email ?? problem.fields?.password ?? problem.message);
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <img className="login-photo" src="/site/img/coaching.jpg?v=2" alt="" />
      {/* Before the page is ready, the browser would put the password into the address. "post" avoids that. */}
      <form className="login-form" method="post" onSubmit={submit} noValidate>
        <img src="/brand/logo.png" alt={CLUB} width={126} height={90} />
        <h1>Admin Panel</h1>
        <p>For the club's team. Log in with the email and password you got from your Admin.</p>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="name@example.com" autoComplete="username" autoFocus required aria-invalid={wrong.email ? true : undefined} onChange={() => setWrong({ ...wrong, email: null })} />
          {wrong.email && <p className="field-error">{wrong.email}</p>}
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="with-button">
            <input id="password" name="password" type={visible ? 'text' : 'password'} placeholder="Your password" autoComplete="current-password" required aria-invalid={wrong.password ? true : undefined} onChange={() => setWrong({ ...wrong, password: null })} />
            <button type="button" className="icon-button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button>
          </div>
          {wrong.password && <p className="field-error">{wrong.password}</p>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary large" disabled={busy}>{busy ? 'Logging in' : 'Log in'}</button>
        <p className="aside"><b>Parent, player or coach?</b> Your login is in the club's app, not here. <a href="/">Back to the website</a></p>
      </form>
    </div>
  );
}
