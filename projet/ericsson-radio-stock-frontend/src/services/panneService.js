import api from './api';

export const getPannes = async () => {
  const response = await api.get('/pannes');
  return response.data;
};

export const createPanne = async (data) => {
  const response = await api.post('/pannes', data);
  return response.data;
};