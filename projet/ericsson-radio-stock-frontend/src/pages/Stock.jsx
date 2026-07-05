import { useEffect, useState } from 'react';
import { getCartes, getCarteInstances, createCarteInstance } from '../services/stockService';
import { getDepots } from '../services/depotService';

function Stock() {
  const [carteInstances, setCarteInstances] = useState([]);
  const [cartes, setCartes] = useState([]);
  const [depots, setDepots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Champs du formulaire
  const [sn, setSn] = useState('');
  const [carteId, setCarteId] = useState('');
  const [depotId, setDepotId] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [instancesData, cartesData, depotsData] = await Promise.all([
        getCarteInstances(),
        getCartes(),
        getDepots(),
      ]);
      setCarteInstances(instancesData);
      setCartes(cartesData);
      setDepots(depotsData);
    } catch (err) {
      setError('Erreur lors du chargement du stock');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createCarteInstance({
        sn: sn,
        carte: { id: parseInt(carteId) },
        depotActuel: { id: parseInt(depotId) },
        statut: 'EN_STOCK',
      });
      setSn('');
      setCarteId('');
      setDepotId('');
      await fetchData();
    } catch (err) {
      setError("Erreur lors de la réception de la carte (SN peut-être déjà existant)");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p>Chargement...</p>;

  return (
    <div>
      <h1>Gestion du Stock</h1>

      <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8, marginBottom: 30 }}>
        <h3>Réceptionner une carte</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Numéro de série (SN)</label>
            <input
              type="text"
              value={sn}
              onChange={(e) => setSn(e.target.value)}
              required
              style={{ padding: 8, minWidth: 180 }}
              placeholder="Ex: SN-2026-000003"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Type de carte</label>
            <select
              value={carteId}
              onChange={(e) => setCarteId(e.target.value)}
              required
              style={{ padding: 8, minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {cartes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.pn} — {c.designation}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Dépôt de réception</label>
            <select
              value={depotId}
              onChange={(e) => setDepotId(e.target.value)}
              required
              style={{ padding: 8, minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {depots.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nom}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={submitting} style={{ padding: '8px 20px' }}>
            {submitting ? 'Envoi...' : 'Réceptionner'}
          </button>
        </form>
        {error && <p style={{ color: 'red', marginTop: 10 }}>{error}</p>}
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ backgroundColor: '#e2e8f0', textAlign: 'left' }}>
            <th style={thStyle}>SN</th>
            <th style={thStyle}>Carte (PN)</th>
            <th style={thStyle}>Statut</th>
            <th style={thStyle}>Dépôt actuel</th>
            <th style={thStyle}>Site actuel</th>
          </tr>
        </thead>
        <tbody>
          {carteInstances.map((ci) => (
            <tr key={ci.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={tdStyle}>{ci.sn}</td>
              <td style={tdStyle}>{ci.carte?.pn}</td>
              <td style={tdStyle}>
                <span style={statutBadge(ci.statut)}>{ci.statut}</span>
              </td>
              <td style={tdStyle}>{ci.depotActuel?.nom || '—'}</td>
              <td style={tdStyle}>{ci.siteActuel?.nom || '—'}</td>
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
    EN_STOCK: '#22c55e',
    INSTALLEE: '#3b82f6',
    DEFECTUEUSE: '#ef4444',
    EN_REPARATION: '#f59e0b',
    RETIREE: '#6b7280',
  };
  return {
    backgroundColor: colors[statut] || '#6b7280',
    color: 'white',
    padding: '4px 10px',
    borderRadius: 12,
    fontSize: 12,
  };
};

export default Stock;