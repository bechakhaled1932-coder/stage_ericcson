import { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getRemplacements, createRemplacement } from '../../services/remplacementService';
import { getPannes } from '../../services/panneService';
import { getCarteInstances } from '../../services/stockService';
import { getSites } from '../../services/siteService';
import { getCurrentUser } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

export default function RemplacementsScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [remplacements, setRemplacements] = useState([]);
  const [pannes, setPannes] = useState([]);
  const [carteInstances, setCarteInstances] = useState([]);
  const [sites, setSites] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [panneInput, setPanneInput] = useState('');
  const [nouvelleCarteId, setNouvelleCarteId] = useState('');
  const [siteInput, setSiteInput] = useState('');
  const [commentaire, setCommentaire] = useState('');
  const [showPanneSuggestions, setShowPanneSuggestions] = useState(false);
  const [showCarteSuggestions, setShowCarteSuggestions] = useState(false);
  const [showSiteSuggestions, setShowSiteSuggestions] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData();
    }
  }, [authLoading, isAuthenticated]);

  const fetchData = async () => {
    try {
      const [remplacementsData, pannesData, instancesData, sitesData, userData] = await Promise.all([
        getRemplacements(),
        getPannes(),
        getCarteInstances(),
        getSites(),
        getCurrentUser(),
      ]);
      setRemplacements(remplacementsData);
      setPannes(pannesData);
      setCarteInstances(instancesData);
      setSites(sitesData);
      setCurrentUser(userData);
    } catch (err) {
      setError('Erreur lors du chargement des remplacements');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const pannesDisponibles = pannes.filter((p) => p.statut !== 'RESOLUE');
  const cartesDisponibles = carteInstances.filter((ci) => ci.statut === 'EN_STOCK');

  const panneSelectionnee = pannesDisponibles.find(
    (p) => p.carteInstance?.sn?.toLowerCase() === panneInput.trim().toLowerCase()
  );
  const carteSelectionnee = cartesDisponibles.find((ci) => ci.id === nouvelleCarteId);

  const pannesFiltrees = pannesDisponibles.filter((p) =>
    p.carteInstance?.sn?.toLowerCase().includes(panneInput.trim().toLowerCase())
  );
  const sitesFiltres = sites.filter((s) =>
    s.nom?.toLowerCase().includes(siteInput.trim().toLowerCase())
  );

  const resetForm = () => {
    setPanneInput('');
    setNouvelleCarteId('');
    setSiteInput('');
    setCommentaire('');
    setError('');
  };

  const handleSubmit = async () => {
    if (!panneSelectionnee) {
      Alert.alert('Erreur', 'Panne introuvable : vérifiez le SN saisi');
      return;
    }
    if (!nouvelleCarteId) {
      Alert.alert('Erreur', 'Veuillez sélectionner une nouvelle carte');
      return;
    }
    if (!siteInput.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un nom de site');
      return;
    }

    setSubmitting(true);
    try {
      await createRemplacement({
        panne: { id: panneSelectionnee.id },
        ancienneCarteInstance: { id: panneSelectionnee.carteInstance.id },
        nouvelleCarteInstance: { id: parseInt(nouvelleCarteId) },
        siteNom: siteInput.trim(),
        technicien: { id: currentUser.id },
        commentaire: commentaire,
      });
      resetForm();
      setModalVisible(false);
      await fetchData();
    } catch (err) {
      Alert.alert('Erreur', 'Erreur lors de la création du remplacement');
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
      <View style={styles.headerRow}>
        <Text style={styles.title}>Remplacements</Text>
      </View>

      {error && !modalVisible && <Text style={styles.error}>{error}</Text>}

      <FlatList
        data={remplacements}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#ffb020']} tintColor="#ffb020" />
        }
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
        contentContainerStyle={{ paddingBottom: 90, flexGrow: 1 }}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          resetForm();
          setModalVisible(true);
        }}
      >
        <Text style={styles.fabText}>+ Déclarer</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Déclarer un remplacement</Text>

              <Text style={styles.fieldLabel}>Panne concernée (SN carte)</Text>
              <TextInput
                style={styles.input}
                value={panneInput}
                onChangeText={(text) => {
                  setPanneInput(text);
                  setShowPanneSuggestions(true);
                }}
                onFocus={() => setShowPanneSuggestions(true)}
                placeholder="Saisir le SN de la carte en panne"
              />
              {showPanneSuggestions && panneInput.length > 0 && pannesFiltrees.length > 0 && (
                <View style={styles.suggestionsBox}>
                  {pannesFiltrees.slice(0, 5).map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      style={styles.suggestionItem}
                      onPress={() => {
                        setPanneInput(p.carteInstance?.sn || '');
                        setShowPanneSuggestions(false);
                      }}
                    >
                      <Text style={styles.suggestionText}>{p.carteInstance?.sn} — {p.cause}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.fieldLabel}>Nouvelle carte</Text>
              <TouchableOpacity
                style={styles.input}
                onPress={() => setShowCarteSuggestions(!showCarteSuggestions)}
              >
                <Text style={carteSelectionnee ? styles.inputText : styles.placeholderText}>
                  {carteSelectionnee
                    ? `${carteSelectionnee.sn} (${carteSelectionnee.carte?.pn})`
                    : '-- Sélectionner une carte --'}
                </Text>
              </TouchableOpacity>
              {showCarteSuggestions && (
                <View style={styles.suggestionsBox}>
                  {cartesDisponibles.map((ci) => (
                    <TouchableOpacity
                      key={ci.id}
                      style={styles.suggestionItem}
                      onPress={() => {
                        setNouvelleCarteId(ci.id);
                        setShowCarteSuggestions(false);
                      }}
                    >
                      <Text style={styles.suggestionText}>{ci.sn} ({ci.carte?.pn})</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.fieldLabel}>Site</Text>
              <TextInput
                style={styles.input}
                value={siteInput}
                onChangeText={(text) => {
                  setSiteInput(text);
                  setShowSiteSuggestions(true);
                }}
                onFocus={() => setShowSiteSuggestions(true)}
                placeholder="Saisir le nom du site"
              />
              {showSiteSuggestions && siteInput.length > 0 && sitesFiltres.length > 0 && (
                <View style={styles.suggestionsBox}>
                  {sitesFiltres.slice(0, 5).map((s) => (
                    <TouchableOpacity
                      key={s.id}
                      style={styles.suggestionItem}
                      onPress={() => {
                        setSiteInput(s.nom);
                        setShowSiteSuggestions(false);
                      }}
                    >
                      <Text style={styles.suggestionText}>{s.nom}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.fieldLabel}>Commentaire (optionnel)</Text>
              <TextInput
                style={styles.input}
                value={commentaire}
                onChangeText={setCommentaire}
                placeholder="Commentaire"
                multiline
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    resetForm();
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  <Text style={styles.submitButtonText}>
                    {submitting ? 'Envoi...' : 'Enregistrer'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#f8fafc' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  headerRow: { marginTop: 12, marginBottom: 12 },
  title: { fontSize: 22, fontWeight: 'bold' },
  error: { color: '#f2545b', marginBottom: 10 },
  empty: { color: '#64748b', textAlign: 'center', marginTop: 40 },
  card: { backgroundColor: 'white', borderRadius: 10, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { color: '#64748b', fontSize: 13 },
  value: { fontWeight: '600', fontSize: 13 },
  commentaire: { color: '#334155', fontSize: 12, marginTop: 8, fontStyle: 'italic' },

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
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, maxHeight: '85%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  fieldLabel: { fontSize: 13, color: '#64748b', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
  },
  inputText: { fontSize: 14, color: '#0f172a' },
  placeholderText: { fontSize: 14, color: '#94a3b8' },
  suggestionsBox: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    marginTop: 4,
    backgroundColor: 'white',
    maxHeight: 160,
  },
  suggestionItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  suggestionText: { fontSize: 13, color: '#334155' },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 10 },
  cancelButton: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center' },
  cancelButtonText: { color: '#64748b', fontWeight: '600' },
  submitButton: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#ffb020', alignItems: 'center' },
  submitButtonText: { color: '#1a1204', fontWeight: '600' },
});