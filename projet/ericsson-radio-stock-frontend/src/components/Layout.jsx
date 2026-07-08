import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function Layout() {
  const { role, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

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

  return (
    <div className="app-shell">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <div className="signal-bars">
            {/*<span></span><span></span><span></span><span></span>*/}
          </div>
          <h3 style={{ color: '#ffffff' }}><img src="/logo/logo.png" alt="Logo" style={{ width: '20px', height: '20px', objectFit: 'contain' }} />   Radio Stock</h3>
        </div>

        {links.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className={`nav-link ${location.pathname === l.to ? 'active' : ''}`}
          >
            {l.label}
          </Link>
        ))}

        {role === 'ADMIN' && (
          <Link
            to="/admin"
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