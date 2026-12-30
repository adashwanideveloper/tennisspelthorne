import { useState, type FormEvent } from 'react';
import { api, ApiError, session } from '../api';
import { Ball } from '../components/ui';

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
      <div className="login-court" aria-hidden="true">
        <svg viewBox="0 0 700 900" preserveAspectRatio="xMidYMid slice">
          <rect width="700" height="900" fill="#4C93F5" />
          <g transform="translate(230 -260) rotate(24)">
            <rect width="560" height="1210" fill="#1668E3" />
            <g fill="none" stroke="#fff" strokeWidth="9">
              <rect width="560" height="1210" />
              <path d="M70 0v1210M490 0v1210M70 280h420M70 930h420M280 280v650" />
              <path d="M-90 605h740" strokeWidth="13" />
            </g>
          </g>
          <circle cx="252" cy="562" r="60" fill="#0F55C2" />
          <g transform="translate(228 528) rotate(-20) scale(3.300)">
            <circle r="19" fill="#DDF044" />
            <path d="M-11-15C-1-6-1 6-11 15M11-15C1-6 1 6 11 15" fill="none" stroke="#fff" strokeWidth="2.200" />
          </g>
        </svg>
      </div>
      <form className="login-form" onSubmit={submit} noValidate>
        <Ball size={44} />
        <h1>Admin Panel</h1>
        <p>Spelthorne Community Tennis</p>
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
