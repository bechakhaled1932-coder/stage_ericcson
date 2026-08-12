import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCarteInstances } from '../../services/stockService';
import { useAuth } from '../../context/AuthContext';

const STATUT_COLORS = {
  EN_STOCK: '#34d399',
  INSTALLEE: '#4c8dff',
  DEFECTUEUSE: '#f2545b',
  EN_REPARATION: '#ffb020',
  RETIREE: '#6b7684',
};

export default function StockScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [carteInstances, setCarteInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData();
    }
  }, [authLoading, isAuthenticated]);

  const fetchData = async () => {
    try {
      const data = await getCarteInstances();
      setCarteInstances(data);
    } catch (err) {
      setError('Erreur lors du chargement du stock');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const stockGroupe = carteInstances.reduce((acc, ci) => {
    const key = `${ci.carte?.id}-${ci.depotActuel?.id}-${ci.statut}`;
    if (!acc[key]) {
      acc[key] = {
        pn: ci.carte?.pn,
        designation: ci.carte?.designation,
        depot: ci.depotActuel?.nom || '—',
        statut: ci.statut,
        quantite: 0,
      };
    }
    acc[key].quantite += 1;
    return acc;
  }, {});
  const stockArray = Object.values(stockGroupe);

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
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Gestion du Stock</Text>
      <FlatList
        data={stockArray}
        keyExtractor={(item, index) => index.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ffb020']} tintColor="#ffb020" />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.pn}>{item.pn}</Text>
              <View style={[styles.badge, { backgroundColor: STATUT_COLORS[item.statut] || '#6b7684' }]}>
                <Text style={styles.badgeText}>{item.statut}</Text>
              </View>
            </View>
            {item.designation && <Text style={styles.designation}>{item.designation}</Text>}
            <View style={styles.cardFooter}>
              <Text style={styles.depot}>{item.depot}</Text>
              <Text style={styles.quantite}>Qté : {item.quantite}</Text>
            </View>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 20, flexGrow: 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  title: { fontSize: 22, fontWeight: 'bold', marginTop: 12, marginBottom: 16 },
  error: { color: '#f2545b' },
  card: { backgroundColor: 'white', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pn: { fontWeight: '700', fontSize: 15 },
  designation: { color: '#64748b', fontSize: 13, marginTop: 2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  depot: { color: '#334155', fontSize: 13 },
  quantite: { fontWeight: '600', fontSize: 13 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '600' },
});