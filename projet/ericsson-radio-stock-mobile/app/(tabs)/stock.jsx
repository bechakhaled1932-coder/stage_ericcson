import { View, Text, StyleSheet } from 'react-native';

export default function StockScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Stock</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f8fafc' },
  title: { fontSize: 24, fontWeight: 'bold' },
});