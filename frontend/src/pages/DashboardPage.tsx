import { useEffect, useState } from 'react';
import { BarChart3, Crown, IndianRupee, LockKeyhole, RefreshCw, Sparkles } from 'lucide-react';
import { api, Need } from '../services/api';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { setSession } = useAuth();
  const [data, setData] = useState<{ totalNeeds: number; hotNeeds: Need[] } | null>(null);
  const [message, setMessage] = useState('');
  const [locked, setLocked] = useState(false);

  async function load() {
    setMessage('');
    try {
      setData(await api.dashboard());
      setLocked(false);
    } catch (err) {
      setLocked(true);
      setMessage((err as Error).message);
    }
  }

  useEffect(() => { load(); }, []);

  async function subscribe() {
    try {
      const order = await api.createSubscriptionOrder();
      setMessage(`Razorpay order created: ${order.orderId} (${order.currency} ${order.amount / 100}). Demo subscription activated for local testing.`);
      const updatedUser = await api.activateDemoSubscription();
      setSession(updatedUser);
      await load();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  if (locked) {
    return (
      <section className="panel lock-panel">
        <p className="eyebrow"><LockKeyhole size={16} /> Premium locked</p>
        <h2>Business analytics are protected behind subscription.</h2>
        <p className="muted">Create a Razorpay order to simulate the paid flow in development. In production, replace demo activation with Razorpay signature verification.</p>
        {message && <p className="error">{message}</p>}
        <button className="btn" onClick={subscribe}><IndianRupee size={16} /> Create order and unlock demo</button>
      </section>
    );
  }

  return (
    <div className="dashboard-grid">
      <section className="panel stat-panel">
        <p className="eyebrow"><BarChart3 size={16} /> Business Dashboard</p>
        <h2>{data?.totalNeeds ?? 0}</h2>
        <span>Total local needs tracked</span>
      </section>
      <section className="panel stat-panel premium">
        <p className="eyebrow"><Crown size={16} /> Paid intelligence</p>
        <h2>Realtime</h2>
        <span>Live vote counts and area demand signals</span>
        <div className="stat-actions">
          <button className="btn ghost" onClick={load}><RefreshCw size={16} /> Refresh</button>
          <button className="btn" onClick={subscribe}><IndianRupee size={16} /> Razorpay order</button>
        </div>
      </section>
      {message && <p className="success dashboard-message">{message}</p>}
      <section className="panel dashboard-list">
        <div className="section-head compact-head">
          <div>
            <p className="eyebrow"><Sparkles size={16} /> Top demand signals</p>
            <h2>Where businesses should look first</h2>
          </div>
        </div>
        {(data?.hotNeeds ?? []).length === 0 && <div className="empty">No demand signals yet.</div>}
        {(data?.hotNeeds ?? []).map((need, index) => (
          <article className="dashboard-row" key={need.id}>
            <div className="rank-number">#{index + 1}</div>
            <div><strong>{need.title}</strong><span>{need.areaName} · {need.category}</span></div>
            <b>{need.realTimeVoteCount ?? need.displayedVoteCount ?? 0} votes</b>
          </article>
        ))}
      </section>
    </div>
  );
}
