import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { login } from '../services/authService';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
  const [loginValue, setLoginValue] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const { loginUser } = useAuth();
  const router = useRouter();

  const handleSubmit = async () => {
  setError('');
  try {
    const data = await login(loginValue, motDePasse);
    console.log('LOGIN RESPONSE:', JSON.stringify(data));
    await loginUser(data.token, data.role);
    router.replace('/(tabs)/dashboard');
  } catch (err) {
    console.log('LOGIN ERROR:', err.message, err.response?.data);
    setError('Login ou mot de passe incorrect');
  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>ERICSSON · TUNISIE</Text>
      <Text style={styles.title}>Radio Stock</Text>

      <TextInput
        style={styles.input}
        placeholder="Identifiant"
        placeholderTextColor="#8d98aa"
        value={loginValue}
        onChangeText={setLoginValue}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Mot de passe"
        placeholderTextColor="#8d98aa"
        value={motDePasse}
        onChangeText={setMotDePasse}
        secureTextEntry
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>Se connecter</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#10141b',
  },
  eyebrow: {
    color: '#ffb020',
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: {
    color: '#e7ecf3',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#212936',
    borderWidth: 1,
    borderColor: '#2a3441',
    borderRadius: 6,
    padding: 12,
    color: '#e7ecf3',
    marginBottom: 12,
  },
  error: {
    color: '#f2545b',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#ffb020',
    padding: 14,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#1a1204',
    fontWeight: '600',
  },
});