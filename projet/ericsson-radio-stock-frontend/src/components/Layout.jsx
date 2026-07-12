import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function Logo() {
  return (
    <div className="sidebar-brand">
      <img src="/logo/logo.png" alt="Radio Stock" className="brand-logo" />
      <h3>Radio Stock</h3>
    </div>
  );
}

function Layout() {
  const { role, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/stock', label: 'Stock' },
    { to: '/pannes', label: 'Pannes' },
    { to: '/remplacements', label: 'Remplacements' },
    { to: '/carte', label: 'carte' },
  ];

  const handleNavClick = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <div className="mobile-topbar">
        <Logo />
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}

      <nav className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="desktop-only">
          <Logo />
        </div>

        {links.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            onClick={handleNavClick}
            className={`nav-link ${location.pathname === l.to ? 'active' : ''}`}
          >
            {l.label}
          </Link>
        ))}

        {role === 'ADMIN' && (
          <Link
            to="/admin"
            onClick={handleNavClick}
            className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}
          >
            Administration
          </Link>
        )}

        <div className="sidebar-footer">
          <p>{role}</p>
          <button
            onClick={toggleTheme}
            className="btn-danger"
            style={{ width: '100%', marginBottom: 8, color: 'var(--text-muted)', borderColor: 'var(--border)' }}
          >
            {theme === 'dark' ? '☀ Mode clair' : '● Mode sombre'}
          </button>
          <button onClick={handleLogout} className="btn-danger" style={{ width: '100%' }}>
            Se déconnecter
          </button>
        </div>
      </nav>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;