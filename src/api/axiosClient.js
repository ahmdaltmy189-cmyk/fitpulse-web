import axios from 'axios';

const axiosClient = axios.create({
  baseURL: 'https://fitpulse.tail9e70b6.ts.net/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// يضيف التوكن تلقائياً لكل طلب
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('fitpulse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosClient;