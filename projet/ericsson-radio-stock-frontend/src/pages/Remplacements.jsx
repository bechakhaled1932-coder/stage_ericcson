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

  const [panneInput, setPanneInput] = useState('');
  const [nouvelleCarteId, setNouvelleCarteId] = useState('');
  const [siteInput, setSiteInput] = useState('');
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

  const pannesDisponibles = pannes.filter((p) => p.statut !== 'RESOLUE');
  const cartesDisponibles = carteInstances.filter((ci) => ci.statut === 'EN_STOCK');

  const panneSelectionnee = pannesDisponibles.find(
    (p) => p.carteInstance?.sn?.toLowerCase() === panneInput.trim().toLowerCase()
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!panneSelectionnee) {
      setError('Panne introuvable : vérifiez le SN saisi');
      return;
    }
    if (!siteInput.trim()) {
      setError('Veuillez saisir un nom de site');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await createRemplacement({
        panne: { id: panneSelectionnee.id },
        ancienneCarteInstance: { id: panneSelectionnee.carteInstance.id },
        nouvelleCarteInstance: { id: parseInt(nouvelleCarteId) },
        siteNom: siteInput.trim(),
        technicien: { id: currentUser.id },
        commentaire: commentaire,
      });
      setPanneInput(''); setNouvelleCarteId(''); setSiteInput(''); setCommentaire('');
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la création du remplacement');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>;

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
            <label>Panne concernée (SN carte)</label>
            <input
              type="text"
              list="pannes-datalist"
              value={panneInput}
              onChange={(e) => setPanneInput(e.target.value)}
              placeholder="Saisir le SN de la carte en panne"
              required
              style={{ minWidth: 220 }}
            />
            <datalist id="pannes-datalist">
              {pannesDisponibles.map((p) => (
                <option key={p.id} value={p.carteInstance?.sn}>
                  {p.carteInstance?.sn} — {p.cause}
                </option>
              ))}
            </datalist>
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
            <input
              type="text"
              list="sites-datalist"
              value={siteInput}
              onChange={(e) => setSiteInput(e.target.value)}
              placeholder="Saisir le nom du site"
              required
              style={{ minWidth: 180 }}
            />
            <datalist id="sites-datalist">
              {sites.map((s) => <option key={s.id} value={s.nom} />)}
            </datalist>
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