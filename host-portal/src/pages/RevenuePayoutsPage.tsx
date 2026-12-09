import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
export default function RevenuePayoutsPage(){const {data}=useQuery({queryKey:['payouts'],queryFn:()=>api.get('/api/portal/host/payouts').then(r=>r.data)});return <><h1 className="text-3xl font-black">Revenue & payouts</h1><div className="card mt-6"><p className="text-4xl font-black">₹{data?.balance||0}</p><button className="btn mt-4">Request payout</button></div></>}
