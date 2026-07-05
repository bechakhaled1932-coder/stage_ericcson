import { useEffect, useState } from 'react';
import { getUtilisateurs, createUtilisateur, deleteUtilisateur, createDepot } from '../services/adminService';
import { getRegions } from '../services/regionService';
import { getDepots } from '../services/depotService';

const ROLES = ['ADMIN', 'RESPONSABLE_STOCK', 'SUPPORT_TECHNIQUE', 'TECHNICIEN_TERRAIN', 'RESPONSABLE_REGIONAL'];

function Admin() {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [depots, setDepots] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Formulaire utilisateur
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [login, setLogin] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [role, setRole] = useState('');
  const [submittingUser, setSubmittingUser] = useState(false);

  // Formulaire dépôt
  const [depotNom, setDepotNom] = useState('');
  const [depotAdresse, setDepotAdresse] = useState('');
  const [depotLat, setDepotLat] = useState('');
  const [depotLng, setDepotLng] = useState('');
  const [depotRegionId, setDepotRegionId] = useState('');
  const [submittingDepot, setSubmittingDepot] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersData, depotsData, regionsData] = await Promise.all([
        getUtilisateurs(),
        getDepots(),
        getRegions(),
      ]);
      setUtilisateurs(usersData);
      setDepots(depotsData);
      setRegions(regionsData);
    } catch (err) {
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmittingUser(true);
    try {
      await createUtilisateur({ nom, prenom, email, login, motDePasse, role });
      setNom(''); setPrenom(''); setEmail(''); setLogin(''); setMotDePasse(''); setRole('');
      await fetchData();
    } catch (err) {
      setError("Erreur lors de la création de l'utilisateur");
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Supprimer cet utilisateur ?')) return;
    try {
      await deleteUtilisateur(id);
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };

  const handleCreateDepot = async (e) => {
    e.preventDefault();
    setSubmittingDepot(true);
    try {
      await createDepot({
        nom: depotNom,
        adresse: depotAdresse,
        latitude: parseFloat(depotLat),
        longitude: parseFloat(depotLng),
        region: { id: parseInt(depotRegionId) },
      });
      setDepotNom(''); setDepotAdresse(''); setDepotLat(''); setDepotLng(''); setDepotRegionId('');
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la création du dépôt');
    } finally {
      setSubmittingDepot(false);
    }
  };

  if (loading) return <p>Chargement...</p>;

  return (
    <div>
      <h1>Administration</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {/* Gestion des utilisateurs */}
      <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8, marginBottom: 30 }}>
        <h3>Créer un utilisateur</h3>
        <form onSubmit={handleCreateUser} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input placeholder="Nom" value={nom} onChange={(e) => setNom(e.target.value)} required style={inputStyle} />
          <input placeholder="Prénom" value={prenom} onChange={(e) => setPrenom(e.target.value)} required style={inputStyle} />
          <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
          <input placeholder="Login" value={login} onChange={(e) => setLogin(e.target.value)} required style={inputStyle} />
          <input placeholder="Mot de passe" type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required style={inputStyle} />
          <select value={role} onChange={(e) => setRole(e.target.value)} required style={inputStyle}>
            <option value="">-- Rôle --</option>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <button type="submit" disabled={submittingUser} style={{ padding: '8px 20px' }}>
            {submittingUser ? 'Envoi...' : 'Créer'}
          </button>
        </form>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
          <thead>
            <tr style={{ backgroundColor: '#e2e8f0', textAlign: 'left' }}>
              <th style={thStyle}>Nom</th>
              <th style={thStyle}>Login</th>
              <th style={thStyle}>Rôle</th>
              <th style={thStyle}>Actif</th>
              <th style={thStyle}>Action</th>
            </tr>
          </thead>
          <tbody>
            {utilisateurs.map((u) => (
              <tr key={u.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={tdStyle}>{u.nom} {u.prenom}</td>
                <td style={tdStyle}>{u.login}</td>
                <td style={tdStyle}>{u.role}</td>
                <td style={tdStyle}>{u.actif ? 'Oui' : 'Non'}</td>
                <td style={tdStyle}>
                  <button onClick={() => handleDeleteUser(u.id)} style={{ color: 'red' }}>Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Gestion des dépôts */}
      <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8 }}>
        <h3>Créer un dépôt</h3>
        <form onSubmit={handleCreateDepot} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input placeholder="Nom" value={depotNom} onChange={(e) => setDepotNom(e.target.value)} required style={inputStyle} />
          <input placeholder="Adresse" value={depotAdresse} onChange={(e) => setDepotAdresse(e.target.value)} style={inputStyle} />
          <input placeholder="Latitude" value={depotLat} onChange={(e) => setDepotLat(e.target.value)} required style={inputStyle} />
          <input placeholder="Longitude" value={depotLng} onChange={(e) => setDepotLng(e.target.value)} required style={inputStyle} />
          <select value={depotRegionId} onChange={(e) => setDepotRegionId(e.target.value)} required style={inputStyle}>
            <option value="">-- Région --</option>
            {regions.map((r) => <option key={r.id} value={r.id}>{r.nom}</option>)}
          </select>
          <button type="submit" disabled={submittingDepot} style={{ padding: '8px 20px' }}>
            {submittingDepot ? 'Envoi...' : 'Créer'}
          </button>
        </form>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
          <thead>
            <tr style={{ backgroundColor: '#e2e8f0', textAlign: 'left' }}>
              <th style={thStyle}>Nom</th>
              <th style={thStyle}>Région</th>
              <th style={thStyle}>Adresse</th>
            </tr>
          </thead>
          <tbody>
            {depots.map((d) => (
              <tr key={d.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={tdStyle}>{d.nom}</td>
                <td style={tdStyle}>{d.region?.nom}</td>
                <td style={tdStyle}>{d.adresse}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const thStyle = { padding: 10 };
const tdStyle = { padding: 10 };
const inputStyle = { padding: 8 };

export default Admin;