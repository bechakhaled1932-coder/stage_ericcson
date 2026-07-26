import api from './api';

export const getCarteInstances = async () => {
  const response = await api.get('/carte-instances');
  return response.data;
};

export const getCartes = async () => {
  const response = await api.get('/cartes');
  return response.data;
};

export const getDepots = async () => {
  const response = await api.get('/depots');
  return response.data;
};