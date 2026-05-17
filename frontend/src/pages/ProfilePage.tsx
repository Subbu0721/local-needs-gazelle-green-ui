import { ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user } = useAuth();
  const access = user?.role === 'BUSINESS'
    ? user.subscriptionActive ? 'Realtime dashboard active' : 'Dashboard locked until subscription'
    : 'Resident feed access';

  return (
    <section className="panel profile-card">
      <p className="eyebrow"><ShieldCheck size={16} /> Account</p>
      <h2>{user?.name}</h2>
      <p className="muted">Your account controls what demand data is visible in the app.</p>
      <div className="profile-grid">
        <div><span>Email</span><strong>{user?.email}</strong></div>
        <div><span>Role</span><strong>{user?.role}</strong></div>
        <div><span>Access</span><strong>{access}</strong></div>
      </div>
      {user?.role === 'BUSINESS' && !user.subscriptionActive && (
        <div className="notice-card"><Sparkles size={18} /><span>Open the Business Dashboard and create a demo Razorpay order to unlock analytics locally.</span></div>
      )}
    </section>
  );
}
