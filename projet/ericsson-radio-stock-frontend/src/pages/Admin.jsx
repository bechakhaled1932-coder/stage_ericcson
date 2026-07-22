import { useEffect, useState } from 'react';
import { getUtilisateurs, createUtilisateur, deleteUtilisateur, createDepot } from '../services/adminService';
import { getRegions } from '../services/regionService';
import { getDepots } from '../services/depotService';
import { importExcel, importStockTemplate } from '../services/importService';
import { getCurrentUser } from '../services/authService';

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

  const [excelFile, setExcelFile] = useState(null);
  const [excelDepotId, setExcelDepotId] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [templateFile, setTemplateFile] = useState(null);
  const [templateDepotId, setTemplateDepotId] = useState('');
  const [importingTemplate, setImportingTemplate] = useState(false);
  const [templateResult, setTemplateResult] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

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

  const handleImportExcel = async (e) => {
    e.preventDefault();
    if (!excelFile || !excelDepotId) return;
    setImporting(true);
    setImportResult(null);
    try {
      const result = await importExcel(excelFile, excelDepotId);
      setImportResult(result);
      await fetchData();
    } catch (err) {
      setError("Erreur lors de l'import du fichier Excel");
    } finally {
      setImporting(false);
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

      <div className="card" style={{ marginBottom: 24 }}>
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

      <div className="card">
        <h3>Importer un fichier Excel</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 16 }}>
          Feuilles attendues : Good Module, Faulty Module, Suivie Retour, Feuil1
        </p>
        <form onSubmit={handleImportExcel} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label>Fichier Excel</label>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setExcelFile(e.target.files[0])}
              required
            />
          </div>
          <div>
            <label>Dépôt de rattachement</label>
            <select
              value={excelDepotId}
              onChange={(e) => setExcelDepotId(e.target.value)}
              required
              style={{ minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {depots.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
            </select>
          </div>
          <button type="submit" disabled={importing} className="btn-primary">
            {importing ? 'Import en cours...' : 'Importer'}
          </button>
        </form>

      {importResult && (
        <p style={{ color: 'var(--status-stock)', fontSize: '0.85rem', marginTop: 12 }}>
    ✓     {importResult.cartesAjoutees} nouvelles cartes, {importResult.carteInstancesCreees} exemplaires physiques créés,{' '}
          {importResult.stockLignes} lignes de stock, {importResult.mouvementLignes} lignes de mouvement importées.
        </p>
      )}
      </div>
    </div>
  );
}

export default Admin;