import { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    const storedToken = await AsyncStorage.getItem('token');
    const storedRole = await AsyncStorage.getItem('role');
    setToken(storedToken);
    setRole(storedRole);
    setLoading(false);
  };

  const loginUser = async (newToken, newRole) => {
    await AsyncStorage.setItem('token', newToken);
    await AsyncStorage.setItem('role', newRole);
    setToken(newToken);
    setRole(newRole);
  };

  const logoutUser = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('role');
    setToken(null);
    setRole(null);
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider value={{ token, role, isAuthenticated, loading, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}