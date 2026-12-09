import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function SettingsPage(){const {data=[]}=useQuery({queryKey:['settings'],queryFn:()=>api.get('/api/portal/admin/settings').then(r=>r.data)});return <><h1 className="text-3xl font-black">Settings</h1><div className="card mt-6">{data.map((s:any)=><p key={s.key} className="border-b py-3 font-mono">{s.key}</p>)}</div></>}
