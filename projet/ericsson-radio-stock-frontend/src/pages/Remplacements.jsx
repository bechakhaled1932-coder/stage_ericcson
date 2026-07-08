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
        getRemplacements(), getPannes(), getCarteInstances(), getSites(), getCurrentUser(),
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
      setPanneId(''); setNouvelleCarteId(''); setSiteId(''); setCommentaire('');
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la création du remplacement');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>;

  const pannesDisponibles = pannes.filter((p) => p.statut !== 'RESOLUE');
  const cartesDisponibles = carteInstances.filter((ci) => ci.statut === 'EN_STOCK');

  return (
    <div>
      <div className="page-header">
        <p className="login-eyebrow">Maintenance</p>
        <h1>Remplacements</h1>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3>Enregistrer un remplacement</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label>Panne concernée</label>
            <input type="text" value={panneSelectionnee ? `${panneSelectionnee.carteInstance?.sn} — ${panneSelectionnee.cause}` : ''} readOnly style={{ minWidth: 220 }} placeholder="Décrire la panne" />
            {/*<select value={panneId} onChange={(e) => setPanneId(e.target.value)} required style={{ minWidth: 220 }}>
              <option value="">-- Sélectionner --</option>
              {pannesDisponibles.map((p) => <option key={p.id} value={p.id}>{p.carteInstance?.sn} — {p.cause}</option>)}
            </select>
            */}
          </div>
          <div>
            <label>Nouvelle carte</label>
            <select value={nouvelleCarteId} onChange={(e) => setNouvelleCarteId(e.target.value)} required style={{ minWidth: 200 }}>
              <option value="">-- Sélectionner --</option>
              {cartesDisponibles.map((ci) => <option key={ci.id} value={ci.id}>{ci.sn} ({ci.carte?.pn})</option>)}
            </select>
          </div>
          <div>
            <label>Site</label>
            <select value={siteId} onChange={(e) => setSiteId(e.target.value)} required style={{ minWidth: 180 }}>
              <option value="">-- Sélectionner --</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </select>
          </div>
          <div>
            <label>Commentaire</label>
            <input type="text" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} style={{ minWidth: 200 }} placeholder="Optionnel" />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Envoi...' : 'Enregistrer'}
          </button>
        </form>
        {error && <p className="error-text">{error}</p>}
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Ancienne carte (SN)</th>
              <th>Nouvelle carte (SN)</th>
              <th>Site</th>
              <th>Technicien</th>
              <th>Commentaire</th>
            </tr>
          </thead>
          <tbody>
            {remplacements.map((r) => (
              <tr key={r.id}>
                <td className="mono">{r.ancienneCarteInstance?.sn}</td>
                <td className="mono">{r.nouvelleCarteInstance?.sn}</td>
                <td>{r.site?.nom}</td>
                <td>{r.technicien?.nom} {r.technicien?.prenom}</td>
                <td>{r.commentaire}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Remplacements;