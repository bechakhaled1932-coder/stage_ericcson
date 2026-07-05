import { useEffect, useState } from 'react';
import { getPannes, createPanne } from '../services/panneService';
import { getCarteInstances } from '../services/stockService';
import { getCurrentUser } from '../services/authService';

function Pannes() {
  const [pannes, setPannes] = useState([]);
  const [carteInstances, setCarteInstances] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Champs du formulaire
  const [carteInstanceId, setCarteInstanceId] = useState('');
  const [cause, setCause] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [pannesData, instancesData, userData] = await Promise.all([
        getPannes(),
        getCarteInstances(),
        getCurrentUser(),
      ]);
      setPannes(pannesData);
      setCarteInstances(instancesData);
      setCurrentUser(userData);
    } catch (err) {
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createPanne({
        carteInstance: { id: parseInt(carteInstanceId) },
        cause: cause,
        statut: 'DECLAREE',
        declarePar: { id: currentUser.id },
      });
      setCarteInstanceId('');
      setCause('');
      await fetchData(); // rafraîchit la liste après création
    } catch (err) {
      setError('Erreur lors de la déclaration de la panne');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p>Chargement...</p>;

  return (
    <div>
      <h1>Gestion des Pannes</h1>

      {/* Formulaire de déclaration */}
      <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8, marginBottom: 30 }}>
        <h3>Déclarer une panne</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Carte concernée</label>
            <select
              value={carteInstanceId}
              onChange={(e) => setCarteInstanceId(e.target.value)}
              required
              style={{ padding: 8, minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {carteInstances.map((ci) => (
                <option key={ci.id} value={ci.id}>
                  {ci.sn} ({ci.carte?.pn})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Cause</label>
            <input
              type="text"
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              required
              style={{ padding: 8, minWidth: 250 }}
              placeholder="Ex: Surchauffe détectée"
            />
          </div>
          <button type="submit" disabled={submitting} style={{ padding: '8px 20px' }}>
            {submitting ? 'Envoi...' : 'Déclarer'}
          </button>
        </form>
        {error && <p style={{ color: 'red', marginTop: 10 }}>{error}</p>}
      </div>

      {/* Liste des pannes existantes */}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ backgroundColor: '#e2e8f0', textAlign: 'left' }}>
            <th style={thStyle}>SN Carte</th>
            <th style={thStyle}>Cause</th>
            <th style={thStyle}>Statut</th>
            <th style={thStyle}>Déclaré par</th>
          </tr>
        </thead>
        <tbody>
          {pannes.map((p) => (
            <tr key={p.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={tdStyle}>{p.carteInstance?.sn}</td>
              <td style={tdStyle}>{p.cause}</td>
              <td style={tdStyle}>
                <span style={statutBadge(p.statut)}>{p.statut}</span>
              </td>
              <td style={tdStyle}>{p.declarePar?.nom} {p.declarePar?.prenom}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const thStyle = { padding: 10 };
const tdStyle = { padding: 10 };

const statutBadge = (statut) => {
  const colors = {
    DECLAREE: '#f59e0b',
    EN_ANALYSE: '#3b82f6',
    EN_REPARATION: '#8b5cf6',
    RESOLUE: '#22c55e',
  };
  return {
    backgroundColor: colors[statut] || '#6b7280',
    color: 'white',
    padding: '4px 10px',
    borderRadius: 12,
    fontSize: 12,
  };
};

export default Pannes;