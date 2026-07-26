import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { getPannes } from '../../services/panneService';

const STATUT_COLORS = {
  DECLAREE: '#ffb020',
  EN_ANALYSE: '#4c8dff',
  EN_REPARATION: '#8b5cf6',
  RESOLUE: '#34d399',
};

export default function PannesScreen() {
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

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ffb020" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gestion des Pannes</Text>
      <FlatList
        data={pannes}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={
          <Text style={styles.empty}>Aucune panne déclarée pour le moment.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.sn}>{item.carteInstance?.sn}</Text>
              <View style={[styles.badge, { backgroundColor: STATUT_COLORS[item.statut] || '#6b7684' }]}>
                <Text style={styles.badgeText}>{item.statut}</Text>
              </View>
            </View>
            {item.cause && <Text style={styles.cause}>{item.cause}</Text>}
            <Text style={styles.declarant}>
              Déclaré par : {item.declarePar?.nom} {item.declarePar?.prenom}
            </Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  error: { color: '#f2545b' },
  empty: { color: '#64748b', textAlign: 'center', marginTop: 40 },
  card: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sn: { fontWeight: '700', fontSize: 15 },
  cause: { color: '#334155', fontSize: 13, marginTop: 6 },
  declarant: { color: '#64748b', fontSize: 12, marginTop: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '600' },
});