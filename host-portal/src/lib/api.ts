import axios from 'axios'
import { useAuthStore } from '../store/auth'
export const api=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL||'http://localhost:8000'})
api.interceptors.request.use(c=>{const t=useAuthStore.getState().accessToken;if(t)c.headers.Authorization=`Bearer ${t}`;return c})
api.interceptors.response.use(r=>r,async(e)=>{const a=useAuthStore.getState();if(e.response?.status===401&&a.refreshToken&&!e.config.__retried){e.config.__retried=true;await a.refresh();return api(e.config)}a.logout();return Promise.reject(e)})
