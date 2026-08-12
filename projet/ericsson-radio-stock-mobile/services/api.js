import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router } from 'expo-router';

// Passe à false pour revenir en détection auto via hostUri (wifi sans restriction, ex: chez toi)
const USE_TUNNEL = true;
// Met à jour cette URL à chaque redémarrage de `cloudflared tunnel --url http://localhost:8081`
const TUNNEL_URL = 'https://sounds-superior-theory-par.trycloudflare.com/api';

function getApiUrl() {
  if (USE_TUNNEL) {
    return TUNNEL_URL;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:8081/api`;
  }
  return 'http://localhost:8081/api';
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