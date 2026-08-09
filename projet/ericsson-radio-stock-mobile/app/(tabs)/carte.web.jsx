import { View, Text, StyleSheet } from 'react-native';

export default function CarteScreen() {
  return (
    <View style={styles.container}>
      <Text style={{ color: '#e7ecf3' }}>Carte non disponible sur le web pour le moment.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#10141b' },
});