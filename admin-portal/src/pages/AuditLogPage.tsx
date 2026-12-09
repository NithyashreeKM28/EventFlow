import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function AuditLogPage(){const {data=[]}=useQuery({queryKey:['audit'],queryFn:()=>api.get('/api/portal/admin/audit').then(r=>r.data)});return <><h1 className="text-3xl font-black">Audit log</h1><div className="card mt-6">{data.map((l:any)=><p key={l.id} className="border-b py-3">{l.action} · {l.actor_email||'system'}</p>)}</div></>}
