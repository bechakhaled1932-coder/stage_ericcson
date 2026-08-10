import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { getRemplacements } from '../../services/remplacementService';
import { useAuth } from '../../context/AuthContext';

export default function RemplacementsScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [remplacements, setRemplacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData();
    }
  }, [authLoading, isAuthenticated]);

  const fetchData = async () => {
    try {
      const data = await getRemplacements();
      setRemplacements(data);
    } catch (err) {
      setError('Erreur lors du chargement des remplacements');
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
      <Text style={styles.title}>Remplacements</Text>
      <FlatList
        data={remplacements}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={<Text style={styles.empty}>Aucun remplacement enregistré pour le moment.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Ancienne carte</Text>
              <Text style={styles.value}>{item.ancienneCarteInstance?.sn}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Nouvelle carte</Text>
              <Text style={styles.value}>{item.nouvelleCarteInstance?.sn}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Site</Text>
              <Text style={styles.value}>{item.site?.nom}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Technicien</Text>
              <Text style={styles.value}>{item.technicien?.nom} {item.technicien?.prenom}</Text>
            </View>
            {item.commentaire && <Text style={styles.commentaire}>{item.commentaire}</Text>}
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
  card: { backgroundColor: 'white', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { color: '#64748b', fontSize: 13 },
  value: { fontWeight: '600', fontSize: 13 },
  commentaire: { color: '#334155', fontSize: 12, marginTop: 8, fontStyle: 'italic' },
});