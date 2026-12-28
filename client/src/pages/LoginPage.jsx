import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Field } from '../components/Field.jsx';

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  // Once login succeeds, `user` is set and this sends them to the home page.
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await login({ email, password });
    } catch (err) {
      setError(err);
      setSending(false);
    }
  }

  return (
    <form className="panel panel-narrow" onSubmit={handleSubmit} noValidate>
      <h1>Log in</h1>
      <p className="muted">Click a teammate and see what breaks if they left tomorrow.</p>
      <ErrorMessage message={error?.message} />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={error?.fieldErrors.email}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={error?.fieldErrors.password}
      />
      <button type="submit" className="button" disabled={sending}>
        {sending ? 'Logging in…' : 'Log in'}
      </button>
      <p>
        New here? <Link to="/signup">Create an account</Link>
      </p>
    </form>
  );
}
