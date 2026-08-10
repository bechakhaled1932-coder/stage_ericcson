import api from './api';

export const getCarteInstances = async () => {
  const response = await api.get('/carte-instances');
  return response.data;
};

export const getCartes = async () => {
  const response = await api.get('/cartes');
  return response.data;
};