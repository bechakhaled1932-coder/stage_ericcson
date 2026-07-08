import api from './api';

export const getCartes = async () => {
  const response = await api.get('/cartes');
  return response.data;
};

export const getCarteInstances = async () => {
  const response = await api.get('/carte-instances');
  return response.data;
};

export const createCarteInstance = async (data) => {
  const response = await api.post('/carte-instances', data);
  return response.data;
};

export const createCarte = async (data) => {
  const response = await api.post('/cartes', data);
  return response.data;
};