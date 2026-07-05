import { useEffect, useState } from 'react';
import { getRemplacements } from '../services/remplacementService';

function Remplacements() {
  const [remplacements, setRemplacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const data = await getRemplacements();
      setRemplacements(data);
    } catch (err) {
      setError('Erreur lors du chargement des remplacements');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Chargement...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;

  return (
    <div>
      <h1>Remplacements</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
        <thead>
          <tr style={{ backgroundColor: '#e2e8f0', textAlign: 'left' }}>
            <th style={thStyle}>Ancienne carte (SN)</th>
            <th style={thStyle}>Nouvelle carte (SN)</th>
            <th style={thStyle}>Site</th>
            <th style={thStyle}>Technicien</th>
            <th style={thStyle}>Commentaire</th>
          </tr>
        </thead>
        <tbody>
          {remplacements.map((r) => (
            <tr key={r.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={tdStyle}>{r.ancienneCarteInstance?.sn}</td>
              <td style={tdStyle}>{r.nouvelleCarteInstance?.sn}</td>
              <td style={tdStyle}>{r.site?.nom}</td>
              <td style={tdStyle}>{r.technicien?.nom} {r.technicien?.prenom}</td>
              <td style={tdStyle}>{r.commentaire}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const thStyle = { padding: 10 };
const tdStyle = { padding: 10 };

export default Remplacements;