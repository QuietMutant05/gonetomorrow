import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Field } from '../components/Field.jsx';

export function SignupPage() {
  const { user, register } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  if (user) return <Navigate to="/" replace />;

  function handleChange(event) {
    setValues({ ...values, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await register(values);
    } catch (err) {
      setError(err);
      setSending(false);
    }
  }

  return (
    <form className="panel panel-narrow" onSubmit={handleSubmit} noValidate>
      <h1>Create an account</h1>
      <ErrorMessage message={error?.message} />
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        value={values.name}
        onChange={handleChange}
        error={error?.fieldErrors.name}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={handleChange}
        error={error?.fieldErrors.email}
      />
      <Field
        label="Password (8 characters or more)"
        name="password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange}
        error={error?.fieldErrors.password}
      />
      <button type="submit" className="button" disabled={sending}>
        {sending ? 'Creating…' : 'Create account'}
      </button>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </form>
  );
}
