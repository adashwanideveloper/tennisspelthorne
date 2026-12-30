import { useState, type FormEvent } from 'react';
import { api, ApiError, session } from '../api';
import { Logo } from '../components/ui';

export function Login() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      const { data } = await api<{ data: { token: string } }>('POST', '/login', values);
      session.start(data.token);
    } catch (e) {
      const problem = e as ApiError;
      setError(problem.fields?.email ?? problem.fields?.password ?? problem.message);
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <img className="login-photo" src="/site/img/coaching.jpg" alt="" />
      <form className="login-form" onSubmit={submit} noValidate>
        <Logo height={96} />
        <h1>Admin Panel</h1>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" autoFocus />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary large" disabled={busy}>{busy ? 'Logging in' : 'Log in'}</button>
      </form>
    </div>
  );
}
