import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { getDepots } from '../services/depotService';
import { getCarteInstances } from '../services/stockService';

// Correction d'un bug connu de react-leaflet : les icônes par défaut ne se chargent pas correctement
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
      <h1>Carte Interactive — Dépôts en Tunisie</h1>
      <div style={{ display: 'flex', gap: 20, marginTop: 20 }}>
        {/* Carte */}
        <div style={{ flex: 2, height: 500 }}>
          <MapContainer center={[34.0, 9.5]} zoom={6.5} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; OpenStreetMap contributors'
            />
            {depots
              .filter((d) => d.latitude && d.longitude)
              .map((depot) => (
                <Marker
                  key={depot.id}
                  position={[depot.latitude, depot.longitude]}
                  eventHandlers={{
                    click: () => setDepotSelectionne(depot),
                  }}
                >
                  <Popup>{depot.nom}</Popup>
                </Marker>
              ))}
          </MapContainer>
        </div>

        {/* Panneau d'inventaire */}
        <div style={{ flex: 1, backgroundColor: 'white', padding: 20, borderRadius: 8 }}>
          {depotSelectionne ? (
            <>
              <h3>{depotSelectionne.nom}</h3>
              <p style={{ color: '#64748b' }}>{depotSelectionne.adresse}</p>
              <h4 style={{ marginTop: 20 }}>Inventaire</h4>
              {inventaireDuDepot(depotSelectionne.id).length === 0 ? (
                <p>Aucune carte en stock dans ce dépôt.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: 6 }}>SN</th>
                      <th style={{ padding: 6 }}>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventaireDuDepot(depotSelectionne.id).map((ci) => (
                      <tr key={ci.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: 6 }}>{ci.sn}</td>
                        <td style={{ padding: 6 }}>{ci.statut}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <p>Clique sur un dépôt pour voir son inventaire.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default CarteInteractive;