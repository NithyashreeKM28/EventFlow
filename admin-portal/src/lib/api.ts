import axios from 'axios'
import { useAuthStore } from '../store/auth'
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000' })
api.interceptors.request.use((config)=>{const token=useAuthStore.getState().accessToken;if(token) config.headers.Authorization=`Bearer ${token}`;return config})
api.interceptors.response.use(r=>r,async(error)=>{const auth=useAuthStore.getState();if(error.response?.status===401 && auth.refreshToken && !error.config.__retried){error.config.__retried=true;await auth.refresh();return api(error.config)}auth.logout();return Promise.reject(error)})
