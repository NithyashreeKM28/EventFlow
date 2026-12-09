import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
export function AdminGuard(){const user=useAuthStore(s=>s.user);return user?<Outlet/>:<Navigate to="/login" replace/>}
export function SuperGuard(){const user=useAuthStore(s=>s.user);return user?.role==='super_admin'?<Outlet/>:<Navigate to="/unauthorized" replace/>}
