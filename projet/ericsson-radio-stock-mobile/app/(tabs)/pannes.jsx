import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, TextInput, Modal, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPannes, createPanne } from '../../services/panneService';
import { getCarteInstances } from '../../services/stockService';
import { getCurrentUser } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

const STATUT_COLORS = {
  DECLAREE: '#ffb020',
  EN_ANALYSE: '#4c8dff',
  EN_REPARATION: '#8b5cf6',
  RESOLUE: '#34d399',
};

export default function PannesScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [pannes, setPannes] = useState([]);
  const [carteInstances, setCarteInstances] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSn, setSelectedSn] = useState('');
  const [selectedCarteId, setSelectedCarteId] = useState(null);
  const [cause, setCause] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData();
    }
  }, [authLoading, isAuthenticated]);

  const fetchData = async () => {
    try {
      const [pannesData, instancesData, userData] = await Promise.all([
        getPannes(),
        getCarteInstances(),
        getCurrentUser(),
      ]);
      setPannes(pannesData);
      setCarteInstances(instancesData);
      setCurrentUser(userData);
    } catch (err) {
      setError('Erreur lors du chargement des pannes');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleSubmit = async () => {
    if (!selectedCarteId || !cause) return;
    setSubmitting(true);
    try {
      await createPanne({
        carteInstance: { id: selectedCarteId },
        cause: cause,
        statut: 'DECLAREE',
        declarePar: { id: currentUser.id },
      });
      setModalVisible(false);
      setSelectedSn('');
      setSelectedCarteId(null);
      setCause('');
      await fetchData();
    } catch (err) {
      setError('Erreur lors de la déclaration');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ffb020" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Gestion des Pannes</Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={pannes}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ffb020']} tintColor="#ffb020" />
        }
        ListEmptyComponent={<Text style={styles.empty}>Aucune panne déclarée pour le moment.</Text>}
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
        contentContainerStyle={{ paddingBottom: 90, flexGrow: 1 }}
      />

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+ Déclarer</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Déclarer une panne</Text>

            <Text style={styles.label}>Carte concernée</Text>
            <View style={styles.pickerContainer}>
              <FlatList
                data={carteInstances}
                keyExtractor={(item) => item.id.toString()}
                style={{ maxHeight: 150 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.pickerItem, selectedSn === item.sn && styles.pickerItemSelected]}
                    onPress={() => {
                      setSelectedSn(item.sn);
                      setSelectedCarteId(item.id);
                    }}
                  >
                    <Text style={styles.pickerItemText}>{item.sn} ({item.carte?.pn})</Text>
                  </TouchableOpacity>
                )}
              />
            </View>

            <Text style={styles.label}>Cause</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Surchauffe détectée"
              value={cause}
              onChangeText={setCause}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
                disabled={submitting || !selectedCarteId || !cause}
              >
                <Text style={styles.submitButtonText}>{submitting ? 'Envoi...' : 'Déclarer'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  header: { marginTop: 12, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: 'bold' },
  error: { color: '#f2545b', marginBottom: 10 },
  empty: { color: '#64748b', textAlign: 'center', marginTop: 40 },
  card: { backgroundColor: 'white', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sn: { fontWeight: '700', fontSize: 15 },
  cause: { color: '#334155', fontSize: 13, marginTop: 6 },
  declarant: { color: '#64748b', fontSize: 12, marginTop: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { color: 'white', fontSize: 10, fontWeight: '600' },
  fab: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: '#ffb020',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 30,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  fabText: { color: '#1a1204', fontWeight: '700', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  label: { fontSize: 13, color: '#64748b', marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 10, fontSize: 14 },
  pickerContainer: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8 },
  pickerItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  pickerItemSelected: { backgroundColor: '#fef3e2' },
  pickerItemText: { fontSize: 13 },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelButton: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  cancelButtonText: { color: '#64748b', fontWeight: '600' },
  submitButton: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#ffb020', alignItems: 'center' },
  submitButtonText: { color: '#1a1204', fontWeight: '600' },
});