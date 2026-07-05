import api from './api';

export const getRegions = async () => {
  const response = await api.get('/regions');
  return response.data;
};