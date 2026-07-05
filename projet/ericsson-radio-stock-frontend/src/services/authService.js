import api from './api';

export const login = async (loginValue, motDePasse) => {
  const response = await api.post('/auth/login', {
    login: loginValue,
    motDePasse: motDePasse,
  });
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};