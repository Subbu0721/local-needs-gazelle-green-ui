import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, MapPinned, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setLoading(true);

    const form = new FormData(event.currentTarget);

    try {
      await login(String(form.get('email')), String(form.get('password')));
      navigate('/');
    } catch (err) {
      setError((err as Error).message || 'Login failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <div className="brand large">
          <span className="brand-mark">LN</span>

          <span>
            <strong>LocalNeeds</strong>
            <small>Local demand discovery</small>
          </span>
        </div>

        <h1>Discover what your area really needs.</h1>

        <p>
          See nearby public needs, support ideas in your locality, and help useful
          businesses understand where they are needed most.
        </p>

        <div className="notice-card auth-location-note">
          <MapPinned size={18} />
          <span>
            Location-based feed shows needs only around your current area.
          </span>
        </div>
      </section>

      <section className="auth-card">
        <p className="eyebrow">
          <LogIn size={16} /> Welcome back
        </p>

        <h2>Login to LocalNeeds</h2>

        <p className="muted">
          Continue to your area feed and check what people near you are requesting.
        </p>

        {error && <p className="error">{error}</p>}

        <form className="form-grid" onSubmit={submit}>
          <label>
            Email
            <input
              name="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </label>

          <button className="btn" type="submit" disabled={loading}>
            <ShieldCheck size={17} />
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="muted">
          New user? <Link to="/register">Create account</Link>
        </p>
      </section>
    </main>
  );
}