import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { getDepots } from '../../services/depotService';
import { getCarteInstances } from '../../services/stockService';
import { useAuth } from '../../context/AuthContext';

export default function CarteScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [depots, setDepots] = useState([]);
  const [carteInstances, setCarteInstances] = useState([]);
  const [depotSelectionne, setDepotSelectionne] = useState(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData();
    }
  }, [authLoading, isAuthenticated]);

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
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{ latitude: 34.0, longitude: 9.5, latitudeDelta: 5, longitudeDelta: 5 }}
      >
        {depots
          .filter((d) => d.latitude && d.longitude)
          .map((depot) => (
            <Marker
              key={depot.id}
              coordinate={{ latitude: depot.latitude, longitude: depot.longitude }}
              title={depot.nom}
              onPress={() => setDepotSelectionne(depot)}
            />
          ))}
      </MapView>

      {depotSelectionne && (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{depotSelectionne.nom}</Text>
          <ScrollView style={{ maxHeight: 150 }}>
            {inventaireDuDepot(depotSelectionne.id).length === 0 ? (
              <Text style={styles.empty}>Aucune carte en stock.</Text>
            ) : (
              inventaireDuDepot(depotSelectionne.id).map((ci) => (
                <View key={ci.id} style={styles.row}>
                  <Text style={styles.sn}>{ci.sn}</Text>
                  <Text style={styles.statut}>{ci.statut}</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  panel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: -2 },
  },
  panelTitle: { fontWeight: '700', fontSize: 16, marginBottom: 8 },
  empty: { color: '#64748b', fontSize: 13 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  sn: { fontSize: 13 },
  statut: { fontSize: 12, color: '#64748b' },
});