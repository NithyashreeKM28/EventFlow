import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
export default function EventsPage(){const {data=[]}=useQuery({queryKey:['host-events'],queryFn:()=>api.get('/api/portal/host/events').then(r=>r.data)});return <><div className="flex items-center justify-between"><h1 className="text-3xl font-black">Events</h1><Link className="btn" to="/events/new">Create</Link></div><div className="mt-6 flex gap-2">{['Published','Drafts','Cancelled','Past'].map(t=><span className="rounded-full bg-white px-4 py-2 text-sm" key={t}>{t}</span>)}</div><div className="card mt-4">{data.map((e:any)=><p key={e.id} className="border-b py-3">{e.title} · {e.status}</p>)}</div></>}
