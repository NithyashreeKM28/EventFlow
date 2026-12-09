import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function RegionsPage(){const {data}=useQuery({queryKey:['regions'],queryFn:()=>api.get('/api/portal/admin/regions').then(r=>r.data)});return <><h1 className="text-3xl font-black">Regions</h1><div className="card mt-6">{(data?.regions||[]).map((r:string)=><span key={r} className="mr-2 rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">{r}</span>)}</div></>}
