import api from './api';

export const getDepots = async () => {
  const response = await api.get('/depots');
  return response.data;
};