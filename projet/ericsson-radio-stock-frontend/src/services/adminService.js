import api from './api';

export const getUtilisateurs = async () => {
  const response = await api.get('/utilisateurs');
  return response.data;
};

export const createUtilisateur = async (data) => {
  const response = await api.post('/utilisateurs', data);
  return response.data;
};

export const deleteUtilisateur = async (id) => {
  await api.delete(`/utilisateurs/${id}`);
};

export const createDepot = async (data) => {
  const response = await api.post('/depots', data);
  return response.data;
};