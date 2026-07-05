import { useEffect, useState } from 'react';
import { getCarteInstances } from '../services/stockService';

function Stock() {
  const [carteInstances, setCarteInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const data = await getCarteInstances();
      setCarteInstances(data);
    } catch (err) {
      setError('Erreur lors du chargement du stock');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Chargement...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div>
      <h1>Gestion du Stock</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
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