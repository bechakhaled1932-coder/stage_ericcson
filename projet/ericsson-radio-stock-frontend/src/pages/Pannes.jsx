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

  const [carteInstanceId, setCarteInstanceId] = useState('');
  const [cause, setCause] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [pannesData, instancesData, userData] = await Promise.all([
        getPannes(), getCarteInstances(), getCurrentUser(),
      ]);
      setPannes(pannesData);
      setCarteInstances(instancesData);
      setCurrentUser(userData);
    } catch {
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await createPanne({
        carteInstance: { id: parseInt(carteInstanceId) },
        cause: cause,
        statut: 'DECLAREE',
        declarePar: { id: currentUser.id },
      });
      setCarteInstanceId(''); setCause('');
      await fetchData();
    } catch {
      setError('Erreur lors de la déclaration de la panne');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>;

  return (
    <div>
      <div className="page-header">
        <p className="login-eyebrow">Maintenance</p>
        <h1>Gestion des Pannes</h1>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3>Déclarer une panne</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label>Carte concernée</label>
            <select value={carteInstanceId} onChange={(e) => setCarteInstanceId(e.target.value)} required style={{ minWidth: 200 }}>
              <option value="">-- Sélectionner --</option>
              {carteInstances.map((ci) => <option key={ci.id} value={ci.id}>{ci.sn} ({ci.carte?.pn})</option>)}
            </select>
          </div>
          <div>
            <label>Cause</label>
            <input type="text" value={cause} onChange={(e) => setCause(e.target.value)} required style={{ minWidth: 250 }} placeholder="Ex: Surchauffe détectée" />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Envoi...' : 'Déclarer'}
          </button>
        </form>
        {error && <p className="error-text">{error}</p>}
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>SN Carte</th>
              <th>Cause</th>
              <th>Statut</th>
              <th>Déclaré par</th>
            </tr>
          </thead>
          <tbody>
            {pannes.map((p) => (
              <tr key={p.id}>
                <td className="mono">{p.carteInstance?.sn}</td>
                <td>{p.cause}</td>
                <td><span className={`badge badge-${p.statut.toLowerCase()}`}>{p.statut}</span></td>
                <td>{p.declarePar?.nom} {p.declarePar?.prenom}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Pannes;