import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
export function HostGuard(){const user=useAuthStore(s=>s.user);if(!user)return <Navigate to="/login" replace/>;if(!user.onboarding_complete)return <Navigate to="/onboarding" replace/>;return <Outlet/>}
