import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router } from 'expo-router';

// Passe à true pour utiliser un tunnel cloudflared (réseau avec restrictions)
// À lancer avec : cloudflared tunnel --url http://localhost:3000
const USE_TUNNEL = false;
const TUNNEL_URL = 'https://wages-zshops-medium-mic.trycloudflare.com/api';

function getApiUrl() {
  // 1. URL fournie par l'environnement (Docker / CI)
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 2. Tunnel
  if (USE_TUNNEL) {
    return TUNNEL_URL;
  }

  // 3. Détection auto via l'IP du PC qui sert Metro, API derrière Nginx (3000)
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:3000/api`;
  }
  return 'http://localhost:3000/api';
}

const API_URL = getApiUrl();
console.log('API_URL UTILISÉE:', API_URL); // Affiche l'URL de l'API utilisée dans la console
const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let refreshSubscribers = [];

function onRefreshed(newToken) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthEndpoint =
      originalRequest.url.includes('/auth/login') ||
      originalRequest.url.includes('/auth/refresh');

    if (
      (error.response?.status === 401 || error.response?.status === 403) &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      const oldToken = await AsyncStorage.getItem('token');

      if (!oldToken) {
        router.replace('/login');
        return Promise.reject(error);
      }

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const response = await axios.post(
            `${API_URL}/auth/refresh`,
            {},
            { headers: { Authorization: `Bearer ${oldToken}` } }
          );
          const { token, role } = response.data;
          await AsyncStorage.setItem('token', token);
          await AsyncStorage.setItem('role', role);
          isRefreshing = false;
          onRefreshed(token);
        } catch (refreshError) {
          isRefreshing = false;
          await AsyncStorage.removeItem('token');
          await AsyncStorage.removeItem('role');
          router.replace('/login');
          return Promise.reject(refreshError);
        }
      }

      return new Promise((resolve) => {
        refreshSubscribers.push((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          resolve(api(originalRequest));
        });
      });
    }

    return Promise.reject(error);
  }
);

export default api;