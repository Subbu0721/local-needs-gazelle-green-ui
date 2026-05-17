import { Link, NavLink, Outlet } from 'react-router-dom';
import { BarChart3, Building2, LogOut, MapPin, PlusCircle, ShieldCheck, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const isBusiness = user?.role === 'BUSINESS' || user?.role === 'ADMIN';
  const isResident = user?.role === 'RESIDENT';

  return (
    <div className="app-shell">
      <header className="nav">
        <div className="nav-inner">
          <Link className="brand" to="/">
            <span className="brand-mark">LN</span>
            <span>
              <strong>LocalNeeds</strong>
              <small>Demand intelligence for local areas</small>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink to="/"><MapPin size={17} /> Feed</NavLink>
            {isResident && <NavLink to="/new"><PlusCircle size={17} /> Post Need</NavLink>}
            {isBusiness && <NavLink to="/dashboard"><BarChart3 size={17} /> Dashboard</NavLink>}
            <NavLink to="/profile"><UserCircle size={17} /> Profile</NavLink>
            <button className="nav-logout" onClick={logout}><LogOut size={17} /> Logout</button>
          </nav>
        </div>
      </header>

      <main className="container">
        <section className="hero-card">
          <div>
            <p className="eyebrow"><MapPin size={16} /> Hyderabad area pulse</p>
            <h1>Find what people need before a business opens there.</h1>
            <p className="subtext">Residents share needs using rank labels. Business users unlock real-time demand counts after subscription.</p>
            <div className="hero-actions">
              <Link className="btn" to="/new"><PlusCircle size={17} /> Create demand signal</Link>
              {isBusiness && <Link className="btn ghost" to="/dashboard"><Building2 size={17} /> View business dashboard</Link>}
            </div>
          </div>
          <div className="hero-stat-stack">
            <div className="metric-card featured">
              <span>Leak prevention</span>
              <strong>Rank-first feed</strong>
              <small>Resident screens do not expose real-time demand.</small>
            </div>
            <div className="mini-grid">
              <div><ShieldCheck size={18} /><strong>JWT</strong><span>secured APIs</span></div>
              <div><BarChart3 size={18} /><strong>Paid</strong><span>analytics tier</span></div>
            </div>
          </div>
        </section>
        <Outlet />
      </main>
    </div>
  );
}
