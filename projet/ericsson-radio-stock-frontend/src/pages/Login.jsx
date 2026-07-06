import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../services/authService';
import { useAuth } from '../context/AuthContext';

function Login() {
  const [loginValue, setLoginValue] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = await login(loginValue, motDePasse);
      loginUser(data.token, data.role);
      navigate('/dashboard');
    } catch (err) {
      setError('Login ou mot de passe incorrect');
    }
  };

  return (
    <div className="login-shell">
      <div className="login-box">
        <div className="card">
          <p className="login-eyebrow">Ericsson · Tunisie</p>
          <h1  >Radio Stock</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.88rem' }}>
            Gestion et traçabilité des cartes radio
          </p>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <label>Identifiant</label>
              <input
                type="text"
                value={loginValue}
                onChange={(e) => setLoginValue(e.target.value)}
                style={{ width: '100%' }}
                required
              />
            </div>
            <div className="form-row">
              <label>Mot de passe</label>
              <input
                type="password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                style={{ width: '100%' }}
                required
              />
            </div>
            {error && <p className="error-text">{error}</p>}
            <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 8 }}>
              Se connecter
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;