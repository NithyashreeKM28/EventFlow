import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'
type User={id:string;email:string;name:string;role:'admin'|'super_admin';assigned_region?:string[]}
type State={user?:User;accessToken?:string;refreshToken?:string;login:(email:string,password:string)=>Promise<void>;refresh:()=>Promise<void>;logout:()=>void}
const base=import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
export const useAuthStore=create<State>()(persist((set,get)=>({login:async(email,password)=>{const {data}=await axios.post(`${base}/api/portal/auth/login`,{email,password,portal:'admin'});set({user:data.user,accessToken:data.access_token,refreshToken:data.refresh_token})},refresh:async()=>{const token=get().refreshToken;if(!token) throw new Error('No refresh token');const {data}=await axios.post(`${base}/api/portal/auth/refresh`,{refresh_token:token});set({user:data.user,accessToken:data.access_token,refreshToken:data.refresh_token})},logout:()=>{const token=get().refreshToken; if(token) axios.post(`${base}/api/portal/auth/logout`,{refresh_token:token}).catch(()=>null); set({user:undefined,accessToken:undefined,refreshToken:undefined})}}),{name:'eventspot_admin_auth'}))
