import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { getDepots } from '../services/depotService';
import { getCarteInstances } from '../services/stockService';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function CarteInteractive() {
  const [depots, setDepots] = useState([]);
  const [carteInstances, setCarteInstances] = useState([]);
  const [depotSelectionne, setDepotSelectionne] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const depotsData = await getDepots();
    const instancesData = await getCarteInstances();
    setDepots(depotsData);
    setCarteInstances(instancesData);
  };

  const inventaireDuDepot = (depotId) => {
    return carteInstances.filter((ci) => ci.depotActuel?.id === depotId);
  };

  return (
    <div>
      <div className="page-header">
        <p className="login-eyebrow">Géographie</p>
        <h1>Carte Interactive — Dépôts en Tunisie</h1>
      </div>

      <div className="map-layout" style={{ display: 'flex', gap: 20 }}>
        <div className="card" style={{ flex: 2, height: 1000, padding: 0, overflow: 'hidden' }}>
          <MapContainer center={[34.0, 9.5]} zoom={6.5} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            {depots.filter((d) => d.latitude && d.longitude).map((depot) => (
              <Marker
                key={depot.id}
                position={[depot.latitude, depot.longitude]}
                eventHandlers={{ click: () => setDepotSelectionne(depot) }}
              >
                <Popup>{depot.nom}</Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="card" style={{ flex: 1 }}>
          {depotSelectionne ? (
            <>
              <h3 style={{ marginBottom: 4 }}>{depotSelectionne.nom}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 20 }}>
                {depotSelectionne.adresse}
              </p>
              <p className="login-eyebrow" style={{ marginBottom: 12 }}>Inventaire</p>
              {inventaireDuDepot(depotSelectionne.id).length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  Aucune carte en stock dans ce dépôt.
                </p>
              ) : (
                <table>
                  <thead>
                    <tr><th>SN</th><th>Statut</th></tr>
                  </thead>
                  <tbody>
                    {inventaireDuDepot(depotSelectionne.id).map((ci) => (
                      <tr key={ci.id}>
                        <td className="mono">{ci.sn}</td>
                        <td><span className={`badge badge-${ci.statut.toLowerCase()}`}>{ci.statut}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>Clique sur un dépôt pour voir son inventaire.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default CarteInteractive;