import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://77.90.53.245:5000/api',
  timeout: 5000, // 5 saniyede cevap gelmezse isteği iptal et ve sonsuz beklemeden kurtul
  withCredentials: true,
});

export default api;