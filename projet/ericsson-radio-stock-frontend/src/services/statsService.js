import api from './api';

export const getCarteInstancesForStats = async () => {
  const response = await api.get('/carte-instances');
  return response.data;
};