import { useEffect, useState } from 'react';
import { getPannes } from '../services/panneService';

function Pannes() {
  const [pannes, setPannes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const data = await getPannes();
      setPannes(data);
    } catch (err) {
      setError('Erreur lors du chargement des pannes');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Chargement...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div>
      <h1>Gestion des Pannes</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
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