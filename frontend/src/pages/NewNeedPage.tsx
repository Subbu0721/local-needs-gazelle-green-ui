import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocateFixed, LockKeyhole, MapPin, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { detectUserLocation, UserLocation } from '../services/location';

export function NewNeedPage() {
  const { user } = useAuth();
  const [error, setError] = useState('');
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();

  if (user?.role !== 'RESIDENT') {
    return (
      <section className="panel lock-panel">
        <p className="eyebrow">
          <LockKeyhole size={16} /> Resident only
        </p>
        <h2>Only resident accounts can post local needs.</h2>
        <p className="muted">
          Business accounts can view paid demand intelligence from the dashboard after subscription.
        </p>
      </section>
    );
  }

  async function detectLocation() {
    setError('');
    setDetecting(true);

    try {
      const detectedLocation = await detectUserLocation();
      setLocation(detectedLocation);
    } catch {
      setError('Please allow location access to create a need in your current area.');
    } finally {
      setDetecting(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setSaving(true);

    const form = new FormData(event.currentTarget);

    try {
      const detectedLocation = location ?? (await detectUserLocation());

      await api.createNeed({
        title: String(form.get('title')),
        description: String(form.get('description')),
        category: String(form.get('category')),
        areaName: detectedLocation.areaName,
        latitude: detectedLocation.latitude,
        longitude: detectedLocation.longitude,
      });

      navigate('/');
    } catch {
      setError('Please allow location access to publish a need in your current area.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="form-layout">
      <div className="panel form-panel">
        <div className="section-head compact-head">
          <div>
            <p className="eyebrow">
              <Send size={16} /> Create signal
            </p>

            <h2>Post a Local Need</h2>

            <p className="muted">
              Create a demand signal for your current area. Your exact latitude and longitude are not shown.
            </p>
          </div>

          <button
            type="button"
            className="btn ghost"
            onClick={detectLocation}
            disabled={detecting}
          >
            <LocateFixed size={16} />
            {detecting ? 'Detecting...' : 'Detect Location'}
          </button>
        </div>

        {location && (
          <p className="location-line">
            <MapPin size={15} />
            {location.areaName}
          </p>
        )}

        {error && <p className="error">{error}</p>}

        <form className="form-grid" onSubmit={submit}>
          <label>
            Title
            <input
              name="title"
              placeholder="Example: Need affordable groceries nearby"
              required
            />
          </label>

          <label>
            Description
            <textarea
              name="description"
              rows={5}
              placeholder="Explain what is missing in your area and why it matters"
              required
            />
          </label>

          <label>
            Category
            <select name="category" required>
              <option value="GROCERY">Grocery</option>
              <option value="FOOD">Food</option>
              <option value="HEALTHCARE">Healthcare</option>
              <option value="TRANSPORT">Transport</option>
              <option value="EDUCATION">Education</option>
              <option value="FITNESS">Fitness</option>
              <option value="OTHER">Other</option>
            </select>
          </label>

          <div className="notice-card">
            <MapPin size={18} />
            <span>
              The app will automatically use your current location to show this need only to nearby residents within 5 km.
            </span>
          </div>

          <button className="btn" type="submit" disabled={saving}>
            <Send size={16} />
            {saving ? 'Publishing...' : 'Publish Need'}
          </button>
        </form>
      </div>
    </section>
  );
}
