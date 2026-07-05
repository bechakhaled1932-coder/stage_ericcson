import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Layout() {
  const { role, logoutUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      {/* Sidebar */}
      <nav
        style={{
          width: 220,
          backgroundColor: '#1e293b',
          color: 'white',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <h3 style={{ marginBottom: 20 }}>Radio Stock</h3>

        <Link to="/dashboard" style={linkStyle}>Dashboard</Link>
        <Link to="/stock" style={linkStyle}>Stock</Link>
        <Link to="/pannes" style={linkStyle}>Pannes</Link>
        <Link to="/remplacements" style={linkStyle}>Remplacements</Link>
        <Link to="/carte" style={linkStyle}>Carte</Link>

        {role === 'ADMIN' && (
          <Link to="/admin" style={linkStyle}>Administration</Link>
        )}

        <div style={{ marginTop: 'auto', paddingTop: 20, borderTop: '1px solid #334155' }}>
          <p style={{ fontSize: 13, opacity: 0.8 }}>Connecté : {role}</p>
          <button onClick={handleLogout} style={{ width: '100%', padding: 8, marginTop: 8 }}>
            Se déconnecter
          </button>
        </div>
      </nav>

      {/* Zone de contenu — chaque page s'affiche ici */}
      <main style={{ flex: 1, padding: 30, backgroundColor: '#f8fafc' }}>
        <Outlet />
      </main>
    </div>
  );
}

const linkStyle = {
  color: 'white',
  textDecoration: 'none',
  padding: '8px 12px',
  borderRadius: 6,
};

export default Layout;