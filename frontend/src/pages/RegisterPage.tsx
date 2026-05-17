import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LocateFixed, MapPin, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { detectUserLocation, UserLocation } from '../services/location';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [loading, setLoading] = useState(false);

  async function detectLocation() {
    setError('');
    setDetecting(true);

    try {
      const detectedLocation = await detectUserLocation();
      setLocation(detectedLocation);
    } catch {
      setError('Please allow location access to create your account.');
    } finally {
      setDetecting(false);
    }
  }

  useEffect(() => {
    detectLocation();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setLoading(true);

    const form = new FormData(event.currentTarget);

    try {
      const detectedLocation = location ?? (await detectUserLocation());

      await register({
        name: String(form.get('name')),
        email: String(form.get('email')),
        password: String(form.get('password')),
        role: String(form.get('role')) as 'RESIDENT' | 'BUSINESS',
        areaName: detectedLocation.areaName,
        latitude: detectedLocation.latitude,
        longitude: detectedLocation.longitude,
      });

      navigate('/');
    } catch (err) {
      setError(
        (err as Error).message ||
          'Registration failed. Please allow location access and try again.',
      );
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

        <h1>Create local demand signals for your area.</h1>

        <p>
          Join as a resident to support nearby needs, or join as a business to
          understand real demand in specific local areas.
        </p>

        <div className="notice-card auth-location-note">
          <MapPin size={18} />
          <span>
            We use your current location to show area-specific needs within 5 km.
          </span>
        </div>
      </section>

      <section className="auth-card wide">
        <p className="eyebrow">
          <UserPlus size={16} /> Start now
        </p>

        <h2>Create account</h2>

        <p className="muted">
          Allow location access so LocalNeeds can connect you to your correct area feed.
        </p>

        {location ? (
          <p className="location-line">
            <MapPin size={15} />
            Detected area: {location.areaName}
            {location.accuracy > 1000 && (
              <span className="muted">Approximate</span>
            )}
          </p>
        ) : (
          <p className="muted">
            {detecting ? 'Detecting your location...' : 'Location not detected yet.'}
          </p>
        )}

        <button
          type="button"
          className="btn ghost"
          onClick={detectLocation}
          disabled={detecting}
        >
          <LocateFixed size={16} />
          {detecting ? 'Detecting...' : 'Detect Again'}
        </button>

        {error && <p className="error">{error}</p>}

        <form className="form-grid" onSubmit={submit}>
          <div className="two-col">
            <label>
              Name
              <input
                name="name"
                placeholder="Enter your name"
                autoComplete="name"
                required
              />
            </label>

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
          </div>

          <div className="two-col">
            <label>
              Password
              <input
                name="password"
                type="password"
                placeholder="Create a password"
                autoComplete="new-password"
                required
              />
            </label>

            <label>
              Role
              <select name="role" required>
                <option value="RESIDENT">Resident</option>
                <option value="BUSINESS">Business</option>
              </select>
            </label>
          </div>

          <div className="notice-card">
            <MapPin size={18} />
            <span>
              Area, latitude, and longitude are detected automatically. You do not need to enter them manually.
            </span>
          </div>

          <button className="btn" type="submit" disabled={loading || detecting}>
            <UserPlus size={16} />
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="muted">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </section>
    </main>
  );
}