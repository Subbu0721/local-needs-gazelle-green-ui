import { useEffect, useMemo, useState } from 'react';
import { Flame, MapPin, Navigation, RefreshCw, Search, TrendingUp } from 'lucide-react';
import { api, Need } from '../services/api';
import { detectUserLocation, UserLocation } from '../services/location';

function labelText(label: Need['rankLabel']) {
  if (label === 'HOT') return '🔥 Hot';
  if (label === 'RISING') return '↑ Rising';
  return '· Normal';
}

function voteButtonText(need: Need) {
  return need.userHasVoted ? 'Voted ✓' : 'Vote';
}

export function FeedPage() {
  const [needs, setNeeds] = useState<Need[]>([]);
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState<number | null>(null);
  const [query, setQuery] = useState('');

  async function load() {
    setLoading(true);
    setError('');

    try {
      const currentLocation = location ?? (await detectUserLocation());

      setLocation(currentLocation);

      const data = await api.feed(
        currentLocation.latitude,
        currentLocation.longitude,
      );

      setNeeds(data.content);
    } catch (err) {
      setError(
        'Allow location access in the browser prompt so LocalNeeds can show needs posted within 5 km of your current location.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function vote(id: number) {
    if (votingId === id) return;

    setVotingId(id);
    setError('');

    const previousNeeds = needs;

    setNeeds((current) =>
      current.map((need) => {
        if (need.id !== id) return need;

        return {
          ...need,
          userHasVoted: !need.userHasVoted,
        };
      }),
    );

    try {
      const updatedNeed = await api.vote(id);

      setNeeds((current) =>
        current.map((need) =>
          need.id === id
            ? {
                ...need,
                userHasVoted: updatedNeed.userHasVoted,
                rankLabel: updatedNeed.rankLabel,
              }
            : need,
        ),
      );
    } catch (err) {
      setNeeds(previousNeeds);
      setError((err as Error).message);
    } finally {
      setVotingId(null);
    }
  }

  const filteredNeeds = useMemo(() => {
    const value = query.trim().toLowerCase();

    if (!value) return needs;

    return needs.filter((need) =>
      [need.title, need.description, need.category, need.areaName].some((field) =>
        field.toLowerCase().includes(value),
      ),
    );
  }, [needs, query]);

  const hotCount = needs.filter((need) => need.rankLabel === 'HOT').length;

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="page-grid">
      <section className="panel feed-panel">
        <div className="section-head">
          <div>
            <p className="eyebrow">
              <Flame size={16} /> Area Feed
            </p>

            <h2>Popular local needs near you</h2>

            <p className="muted">
              Showing demand signals within 5 km of your current location.
            </p>

            {location && (
              <p className="location-line">
                <MapPin size={15} />
                {location.areaName}
                {location.accuracy > 1000 && (
                  <span className="muted"> Location may be approximate</span>
        )}
              </p>
            )}
          </div>

          <button className="btn ghost" onClick={load} disabled={loading}>
            <RefreshCw size={16} /> {location ? 'Refresh Location' : 'Allow Location'}
          </button>
        </div>

        <div className="toolbar">
          <label className="search-box">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by category, area, or title"
            />
          </label>

          <span className="toolbar-chip">{needs.length} nearby signals</span>
          <span className="toolbar-chip hot">{hotCount} hot</span>
          <span className="toolbar-chip">5 km radius</span>
        </div>

        {error && (
          <div className="error location-error">
            <span>{error}</span>
            <button className="btn compact ghost" onClick={load} disabled={loading}>
              Allow location access
            </button>
          </div>
        )}

        {loading && (
          <p className="muted">
            When your browser asks for location access, choose Allow to load nearby needs automatically.
          </p>
        )}

        {!loading && filteredNeeds.length === 0 && (
          <div className="empty">
            No matching needs found within 5 km. Create the first signal for your area.
          </div>
        )}

        <div className="need-list">
          {filteredNeeds.map((need) => (
            <article
              className={`need-card ${need.userHasVoted ? 'need-card-voted' : ''}`}
              key={need.id}
            >
              <div className="need-topline">
                <span className={`rank rank-${need.rankLabel.toLowerCase()}`}>
                  {labelText(need.rankLabel)}
                </span>

                <span className="pill">{need.category}</span>

                <span className="distance">
                  <Navigation size={14} /> {need.distanceKm?.toFixed(1) ?? '0.0'} km
                </span>
              </div>

              <h3>{need.title}</h3>

              <p>{need.description}</p>

              <div className="need-footer">
                <span className="muted">
                  <MapPin size={14} /> {need.areaName}
                </span>

                <button
                  className={`btn compact vote-btn ${need.userHasVoted ? 'voted' : ''}`}
                  onClick={() => vote(need.id)}
                  disabled={votingId === need.id}
                >
                  {votingId === need.id ? 'Saving...' : voteButtonText(need)}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <aside className="panel insights-panel">
        <p className="eyebrow">
          <TrendingUp size={16} /> Local Demand Logic
        </p>

        <h2>Area-specific signals</h2>

        <div className="insight">
          <strong>Residents</strong>
          <span>Only see public preferences within 5 km of their current location.</span>
        </div>

        <div className="insight">
          <strong>Businesses</strong>
          <span>Use the dashboard to view exact real-time demand counts.</span>
        </div>

        <div className="insight">
          <strong>Privacy</strong>
          <span>Exact latitude and longitude are not shown in the form.</span>
        </div>
      </aside>
    </div>
  );
}
