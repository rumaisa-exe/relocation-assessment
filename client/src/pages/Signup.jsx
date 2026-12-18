// FR-001 Sign up (Customer accounts only; Reviewer and Owner are seeded)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Alert, Field } from '../components/ui.jsx';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (form.name.trim().length < 2) local.name = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) local.email = 'Enter a valid email';
    if (form.password.length < 8) local.password = 'Password must be at least 8 characters';
    setErrors(local); setError('');
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await signup(form.name, form.email, form.password);
      navigate('/customer');
    } catch (err) { setErrors(err.errors); setError(err.field ? '' : err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-page">
      <form className="card auth" onSubmit={submit} noValidate>
        <h1>Create your account</h1>
        <Alert>{error}</Alert>
        <Field label="Full name" error={errors.name}><input value={form.name} onChange={set('name')} /></Field>
        <Field label="Email" error={errors.email}><input type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters"><input type="password" value={form.password} onChange={set('password')} /></Field>
        <button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
