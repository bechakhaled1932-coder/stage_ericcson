import api from './api';

export const importExcel = async (file, depotId) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('depotId', depotId);
  const response = await api.post('/import/excel', formData);
  return response.data;
};

export const importStockTemplate = async (file, depotId, utilisateurId) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('depotId', depotId);
  formData.append('utilisateurId', utilisateurId);
  const response = await api.post('/import/stock-template', formData);
  return response.data;
};

export const importRetourManuel = async (data) => {
  const response = await api.post('/import/retours/manuel', data);
  return response.data;
};

export const importStockManuel = async (data) => {
  const response = await api.post('/import/stock-simple/manuel', data);
  return response.data;
};