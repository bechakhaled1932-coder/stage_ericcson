import { useEffect, useState } from 'react';
import { getRemplacements, createRemplacement } from '../services/remplacementService';
import { getPannes } from '../services/panneService';
import { getCarteInstances } from '../services/stockService';
import { getSites } from '../services/siteService';
import { getCurrentUser } from '../services/authService';

function Remplacements() {
  const [remplacements, setRemplacements] = useState([]);
  const [pannes, setPannes] = useState([]);
  const [carteInstances, setCarteInstances] = useState([]);
  const [sites, setSites] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Champs du formulaire
  const [panneId, setPanneId] = useState('');
  const [nouvelleCarteId, setNouvelleCarteId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [commentaire, setCommentaire] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [remplacementsData, pannesData, instancesData, sitesData, userData] = await Promise.all([
        getRemplacements(),
        getPannes(),
        getCarteInstances(),
        getSites(),
        getCurrentUser(),
      ]);
      setRemplacements(remplacementsData);
      setPannes(pannesData);
      setCarteInstances(instancesData);
      setSites(sitesData);
      setCurrentUser(userData);
    } catch (err) {
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  // Panne sélectionnée, pour en extraire l'ancienne carte automatiquement
  const panneSelectionnee = pannes.find((p) => p.id === parseInt(panneId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createRemplacement({
        panne: { id: parseInt(panneId) },
        ancienneCarteInstance: { id: panneSelectionnee.carteInstance.id },
        nouvelleCarteInstance: { id: parseInt(nouvelleCarteId) },
        site: { id: parseInt(siteId) },
        technicien: { id: currentUser.id },
        commentaire: commentaire,
      });
      setPanneId('');
      setNouvelleCarteId('');
      setSiteId('');
      setCommentaire('');
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la création du remplacement');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p>Chargement...</p>;

  // On ne propose que les pannes pas encore résolues comme candidates au remplacement
  const pannesDisponibles = pannes.filter((p) => p.statut !== 'RESOLUE');

  // On ne propose que les cartes en stock comme "nouvelle carte"
  const cartesDisponibles = carteInstances.filter((ci) => ci.statut === 'EN_STOCK');

  return (
    <div>
      <h1>Remplacements</h1>

      <div style={{ backgroundColor: 'white', padding: 20, borderRadius: 8, marginBottom: 30 }}>
        <h3>Enregistrer un remplacement</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Panne concernée</label>
            <select
              value={panneId}
              onChange={(e) => setPanneId(e.target.value)}
              required
              style={{ padding: 8, minWidth: 220 }}
            >
              <option value="">-- Sélectionner --</option>
              {pannesDisponibles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.carteInstance?.sn} — {p.cause}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Nouvelle carte</label>
            <select
              value={nouvelleCarteId}
              onChange={(e) => setNouvelleCarteId(e.target.value)}
              required
              style={{ padding: 8, minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {cartesDisponibles.map((ci) => (
                <option key={ci.id} value={ci.id}>
                  {ci.sn} ({ci.carte?.pn})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Site</label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              required
              style={{ padding: 8, minWidth: 180 }}
            >
              <option value="">-- Sélectionner --</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 4 }}>Commentaire</label>
            <input
              type="text"
              value={commentaire}
              onChange={(e) => setCommentaire(e.target.value)}
              style={{ padding: 8, minWidth: 200 }}
              placeholder="Optionnel"
            />
          </div>

          <button type="submit" disabled={submitting} style={{ padding: '8px 20px' }}>
            {submitting ? 'Envoi...' : 'Enregistrer'}
          </button>
        </form>
        {error && <p style={{ color: 'red', marginTop: 10 }}>{error}</p>}
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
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