import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function HostsPage(){const {data}=useQuery({queryKey:['hosts'],queryFn:()=>api.get('/api/portal/admin/hosts').then(r=>r.data)});return <><h1 className="text-3xl font-black">Hosts</h1><div className="card mt-6"><h2 className="font-bold">Pending applications</h2>{(data?.applications||[]).map((a:any)=><p key={a.id} className="border-b py-3">{a.full_name} · {a.city} · {a.status}</p>)}</div></>}
