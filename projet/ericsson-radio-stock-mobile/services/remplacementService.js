import api from './api';

export const getRemplacements = async () => {
  const response = await api.get('/remplacements');
  return response.data;
};

export const createRemplacement = async (data) => {
  const response = await api.post('/remplacements', data);
  return response.data;
};