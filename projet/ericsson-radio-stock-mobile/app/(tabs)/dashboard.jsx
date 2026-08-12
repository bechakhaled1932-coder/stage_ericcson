import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PieChart, BarChart } from 'react-native-gifted-charts';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { getCarteInstancesForStats } from '../../services/statsService';

const STATUT_COLORS = {
  EN_STOCK: '#34d399',
  INSTALLEE: '#4c8dff',
  DEFECTUEUSE: '#f2545b',
  EN_REPARATION: '#ffb020',
  RETIREE: '#6b7684',
};

export default function DashboardScreen() {
  const { role, logoutUser, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [carteInstances, setCarteInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData();
    }
  }, [authLoading, isAuthenticated]);

  const fetchData = async () => {
    try {
      const data = await getCarteInstancesForStats();
      setCarteInstances(data);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await logoutUser();
    router.replace('/login');
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ffb020" />
      </View>
    );
  }

  const statutCounts = carteInstances.reduce((acc, ci) => {
    acc[ci.statut] = (acc[ci.statut] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(statutCounts).map(([statut, count]) => ({
    value: count,
    color: STATUT_COLORS[statut] || '#94a3b8',
    text: statut,
  }));

  const depotCounts = carteInstances.reduce((acc, ci) => {
    const nom = ci.depotActuel?.nom || 'Non affecté';
    acc[nom] = (acc[nom] || 0) + 1;
    return acc;
  }, {});
  const barData = Object.entries(depotCounts).map(([depot, count]) => ({
    value: count,
    label: depot.length > 8 ? depot.slice(0, 8) + '…' : depot,
    frontColor: '#ffb020',
  }));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ffb020']} tintColor="#ffb020" />
        }
      >
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.subtitle}>Connecté en tant que : {role}</Text>

        <TouchableOpacity onPress={handleLogout} style={{ marginBottom: 16 }}>
          <Text style={{ color: '#f2545b', fontWeight: '600' }}>Se déconnecter</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Répartition par statut</Text>
          <View style={{ alignItems: 'center', marginTop: 10 }}>
            <PieChart data={pieData} radius={90} showText textColor="white" textSize={10} />
          </View>
          <View style={styles.legend}>
            {pieData.map((d, i) => (
              <View key={i} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: d.color }]} />
                <Text style={styles.legendText}>{d.text} ({d.value})</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quantité par dépôt</Text>
          <BarChart
            data={barData}
            barWidth={28}
            spacing={20}
            roundedTop
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor="#e2e8f0"
            noOfSections={4}
            height={200}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  title: { fontSize: 22, fontWeight: 'bold', marginTop: 12 },
  subtitle: { color: '#64748b', marginBottom: 16, marginTop: 2 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { fontWeight: '700', fontSize: 15, marginBottom: 8 },
  legend: { marginTop: 16, gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: '#334155' },
});