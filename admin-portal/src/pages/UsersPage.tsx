import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function UsersPage(){const {data=[]}=useQuery({queryKey:['users'],queryFn:()=>api.get('/api/portal/admin/users').then(r=>r.data)});return <><h1 className="text-3xl font-black">Users</h1><div className="card mt-6">{data.map((u:any)=><p key={u.id} className="border-b py-3">{u.email} · {u.role} · {u.banned?'Banned':'Active'}</p>)}</div></>}
