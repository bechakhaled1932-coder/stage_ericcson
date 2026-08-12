import { useEffect, useState } from 'react';
import { getCartes, getCarteInstances, createCarteInstance, createCarte } from '../services/stockService';
import { getDepots } from '../services/depotService';

function Stock() {
  const [carteInstances, setCarteInstances] = useState([]);
  const [cartes, setCartes] = useState([]);
  const [depots, setDepots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [sn, setSn] = useState('');
  const [quantite, setQuantite] = useState(1);
  const [carteId, setCarteId] = useState('');
  const [depotId, setDepotId] = useState('');

  const [nouveauPn, setNouveauPn] = useState('');
  const [nouvelleDesignation, setNouvelleDesignation] = useState('');

  const [searchTerm, setSearchTerm] = useState('');

  const NOUVEAU_TYPE = 'NOUVEAU';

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
      let finalCarteId = carteId;

      if (carteId === NOUVEAU_TYPE) {
        const nouvelleCarte = await createCarte({
          pn: nouveauPn,
          designation: nouvelleDesignation || nouveauPn,
        });
        finalCarteId = nouvelleCarte.id;
      }

      const nb = parseInt(quantite) || 1;

      for (let i = 1; i <= nb; i++) {
        const snFinal = nb === 1 ? sn : `${sn}-${i}`;
        await createCarteInstance({
          sn: snFinal,
          carte: { id: parseInt(finalCarteId) },
          depotActuel: { id: parseInt(depotId) },
          statut: 'EN_STOCK',
        });
      }

      setSn('');
      setQuantite(1);
      setCarteId('');
      setDepotId('');
      setNouveauPn('');
      setNouvelleDesignation('');
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la réception (SN peut-être déjà existant)');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>;

  const stockGroupe = carteInstances.reduce((acc, ci) => {
    const key = `${ci.carte?.id}-${ci.depotActuel?.id}-${ci.statut}`;
    if (!acc[key]) {
      acc[key] = {
        pn: ci.carte?.pn,
        designation: ci.carte?.designation,
        depot: ci.depotActuel?.nom || '—',
        statut: ci.statut,
        quantite: 0,
        sns: [],
      };
    }
    acc[key].quantite += 1;
    acc[key].sns.push(ci.sn);
    return acc;
  }, {});
  const stockGroupeArray = Object.values(stockGroupe);

  const stockFiltre = stockGroupeArray.filter((g) => {
    const term = searchTerm.toLowerCase();
    return (
      g.pn?.toLowerCase().includes(term) ||
      g.designation?.toLowerCase().includes(term) ||
      g.depot?.toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <div className="page-header">
        <p className="login-eyebrow">Stock</p>
        <h1>Gestion du Stock</h1>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3>Réceptionner une carte</h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label>Numéro de série de base (SN)</label>
            <input
              type="text"
              value={sn}
              onChange={(e) => setSn(e.target.value)}
              required
              style={{ minWidth: 180 }}
              placeholder="Ex: SN-2026-000003"
            />
          </div>

          <div>
            <label>Quantité</label>
            <input
              type="number"
              min="1"
              value={quantite}
              onChange={(e) => setQuantite(e.target.value)}
              required
              style={{ minWidth: 90 }}
            />
          </div>

          <div>
            <label>Type de carte</label>
            <select
              value={carteId}
              onChange={(e) => setCarteId(e.target.value)}
              required
              style={{ minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {cartes.map((c) => (
                <option key={c.id} value={c.id}>{c.pn} — {c.designation}</option>
              ))}
              <option value={NOUVEAU_TYPE}>+ Taper un nouveau type manuellement</option>
            </select>
          </div>

          {carteId === NOUVEAU_TYPE && (
            <>
              <div>
                <label>Part Number (PN)</label>
                <input
                  type="text"
                  value={nouveauPn}
                  onChange={(e) => setNouveauPn(e.target.value)}
                  required
                  style={{ minWidth: 160 }}
                  placeholder="Ex: PN-RADIO-5G-002"
                />
              </div>
              <div>
                <label>Désignation (optionnel)</label>
                <input
                  type="text"
                  value={nouvelleDesignation}
                  onChange={(e) => setNouvelleDesignation(e.target.value)}
                  style={{ minWidth: 200 }}
                  placeholder="Ex: Carte RADIO 5G Ericsson"
                />
              </div>
            </>
          )}

          <div>
            <label>Dépôt de réception</label>
            <select
              value={depotId}
              onChange={(e) => setDepotId(e.target.value)}
              required
              style={{ minWidth: 200 }}
            >
              <option value="">-- Sélectionner --</option>
              {depots.map((d) => <option key={d.id} value={d.id}>{d.nom}</option>)}
            </select>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Envoi...' : 'Réceptionner'}
          </button>
        </form>
        {quantite > 1 && (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: 10 }}>
            {quantite} cartes seront créées avec les SN : {sn || '...'}-1, {sn || '...'}-2, ... {sn || '...'}-{quantite}
          </p>
        )}
        {error && <p className="error-text">{error}</p>}
      </div>

      <div className="card">
        <div style={{ marginBottom: 16 }}>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher par PN, désignation ou dépôt..."
            style={{ width: '100%', maxWidth: 320 }}
          />
        </div>
        <table>
          <thead>
            <tr>
              <th>Carte (PN)</th>
              <th>Désignation</th>
              <th>Dépôt</th>
              <th>Statut</th>
              <th>Quantité</th>
            </tr>
          </thead>
          <tbody>
            {stockFiltre.map((g, index) => (
              <tr key={index}>
                <td className="mono">{g.pn}</td>
                <td>{g.designation}</td>
                <td>{g.depot}</td>
                <td><span className={`badge badge-${g.statut.toLowerCase()}`}>{g.statut}</span></td>
                <td style={{ fontWeight: 600 }}>{g.quantite}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {stockFiltre.length === 0 && (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 12 }}>
            Aucun résultat pour cette recherche.
          </p>
        )}
      </div>
    </div>
  );
}

export default Stock;