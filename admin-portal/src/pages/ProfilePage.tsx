import { useAuthStore } from '../store/auth'
export default function ProfilePage(){const user=useAuthStore(s=>s.user);return <><h1 className="text-3xl font-black">Profile</h1><div className="card mt-6"><p>{user?.name}</p><p className="text-slate-500">{user?.email}</p><button className="btn mt-4">Change password</button></div></>}
