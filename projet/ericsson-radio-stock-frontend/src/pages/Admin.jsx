import { useEffect, useState } from 'react';
import { getUtilisateurs, createUtilisateur, deleteUtilisateur, createDepot } from '../services/adminService';
import { getRegions } from '../services/regionService';
import { getDepots } from '../services/depotService';
import { importExcel } from '../services/importService';

const ROLES = ['ADMIN', 'RESPONSABLE_STOCK', 'SUPPORT_TECHNIQUE', 'TECHNICIEN_TERRAIN', 'RESPONSABLE_REGIONAL'];

function Admin() {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [depots, setDepots] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [login, setLogin] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [role, setRole] = useState('');
  const [submittingUser, setSubmittingUser] = useState(false);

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
        getUtilisateurs(), getDepots(), getRegions(),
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
        nom: depotNom, adresse: depotAdresse,
        latitude: parseFloat(depotLat), longitude: parseFloat(depotLng),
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

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>;

  return (
    <div>
      <div className="page-header">
        <p className="login-eyebrow">Administration</p>
        <h1>Utilisateurs & Dépôts</h1>
      </div>
      {error && <p className="error-text" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="card" style={{ marginBottom: 24 }}>
        <h3>Créer un utilisateur</h3>
        <form onSubmit={handleCreateUser} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input placeholder="Nom" value={nom} onChange={(e) => setNom(e.target.value)} required />
          <input placeholder="Prénom" value={prenom} onChange={(e) => setPrenom(e.target.value)} required />
          <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input placeholder="Login" value={login} onChange={(e) => setLogin(e.target.value)} required />
          <input placeholder="Mot de passe" type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required />
          <select value={role} onChange={(e) => setRole(e.target.value)} required>
            <option value="">-- Rôle --</option>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <button type="submit" disabled={submittingUser} className="btn-primary">
            {submittingUser ? 'Envoi...' : 'Créer'}
          </button>
        </form>

        <table style={{ marginTop: 20 }}>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Login</th>
              <th>Rôle</th>
              <th>Actif</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {utilisateurs.map((u) => (
              <tr key={u.id}>
                <td>{u.nom} {u.prenom}</td>
                <td className="mono">{u.login}</td>
                <td>{u.role}</td>
                <td>{u.actif ? 'Oui' : 'Non'}</td>
                <td><button onClick={() => handleDeleteUser(u.id)} className="btn-danger">Supprimer</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Créer un dépôt</h3>
        <form onSubmit={handleCreateDepot} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input placeholder="Nom" value={depotNom} onChange={(e) => setDepotNom(e.target.value)} required />
          <input placeholder="Adresse" value={depotAdresse} onChange={(e) => setDepotAdresse(e.target.value)} />
          <input placeholder="Latitude" value={depotLat} onChange={(e) => setDepotLat(e.target.value)} required />
          <input placeholder="Longitude" value={depotLng} onChange={(e) => setDepotLng(e.target.value)} required />
          <select value={depotRegionId} onChange={(e) => setDepotRegionId(e.target.value)} required>
            <option value="">-- Région --</option>
            {regions.map((r) => <option key={r.id} value={r.id}>{r.nom}</option>)}
          </select>
          <button type="submit" disabled={submittingDepot} className="btn-primary">
            {submittingDepot ? 'Envoi...' : 'Créer'}
          </button>
        </form>

        <table style={{ marginTop: 20 }}>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Région</th>
              <th>Adresse</th>
            </tr>
          </thead>
          <tbody>
            {depots.map((d) => (
              <tr key={d.id}>
                <td>{d.nom}</td>
                <td>{d.region?.nom}</td>
                <td>{d.adresse}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Admin;