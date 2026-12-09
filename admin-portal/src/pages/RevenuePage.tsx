import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function RevenuePage(){const {data}=useQuery({queryKey:['revenue'],queryFn:()=>api.get('/api/portal/admin/revenue').then(r=>r.data)});return <><h1 className="text-3xl font-black">Revenue</h1><div className="card mt-6"><p className="text-4xl font-black">₹{data?.total_revenue||0}</p><button className="btn mt-4">Trigger payouts</button></div></>}
