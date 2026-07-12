import api from './api';

export const importExcel = async (file, depotId) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('depotId', depotId);
  const response = await api.post('/import/excel', formData);
  return response.data;
};