import { BarChart3, CalendarCheck, IndianRupee, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { adminStats, getEvents } from '../lib/api'
import SeatMapBuilder from '../components/new/SeatMapBuilder'
import TypeDetailsForm from '../components/new/TypeDetailsForm'

export default function Admin() {
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState([])
  const [editing, setEditing] = useState(null)
  const [editTab, setEditTab] = useState('type')
  useEffect(() => { adminStats().then(setStats); getEvents().then(setEvents) }, [])
  const cards = [
    ['Events', stats?.total_events, CalendarCheck],
    ['Bookings', stats?.total_bookings, BarChart3],
    ['Revenue', `₹${Number(stats?.revenue || 0).toLocaleString('en-IN')}`, IndianRupee],
    ['Users', stats?.total_users, Users],
  ]
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 pb-24">
      <h1 className="text-4xl font-extrabold">Admin dashboard</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-4">{cards.map(([label, value, Icon]) => <div key={label} className="rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#1b1924]"><Icon className="text-violetSpot" /><p className="mt-4 text-sm font-bold text-stone-500">{label}</p><p className="text-3xl font-extrabold">{value ?? '-'}</p></div>)}</div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="overflow-hidden rounded-lg border border-black/10 bg-white dark:border-white/10 dark:bg-[#1b1924]">
          <div className="border-b border-black/10 p-4 font-extrabold dark:border-white/10">Event management</div>
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><tbody>{events.map((event) => <tr key={event.id} className="border-b border-black/5 dark:border-white/5"><td className="p-4 font-bold">{event.title}</td><td className="p-4 capitalize">{event.category.replaceAll('_', ' ')}</td><td className="p-4"><span className="rounded bg-emerald-600 px-2 py-1 text-xs font-bold text-white">{event.status}</span></td><td className="p-4 text-right"><button onClick={() => { setEditing(event); setEditTab('type') }} className="font-bold text-violetSpot">Edit event</button></td></tr>)}</tbody></table></div>
        </section>
        <aside className="rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#1b1924]">
          <h2 className="text-xl font-extrabold">Analytics</h2>
          <div className="mt-5 flex h-52 items-end gap-3">{events.map((event) => <div key={event.id} className="flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t bg-violetSpot" style={{ height: `${50 + event.ticket_types.reduce((s, t) => s + t.seats_booked, 0) / 3}px` }} /><span className="text-xs font-bold uppercase">{event.category.slice(0, 3)}</span></div>)}</div>
          <div className="mt-6 rounded bg-stone-50 p-4 dark:bg-white/10"><p className="font-bold">Organizer subset ready</p><p className="mt-1 text-sm text-stone-500">Use role checks and organizer_id filters for owner-only events.</p></div>
        </aside>
      </div>
      {editing && <section className="mt-8 premium-panel p-6">
        <div className="mb-6 flex items-center justify-between"><div><p className="eyebrow">Host tools</p><h2 className="text-2xl font-black">Edit · {editing.title}</h2></div><button onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2 font-bold">Close</button></div>
        <div className="mb-6 flex gap-2 border-b border-black/10 pb-3 dark:border-white/10">
          <button onClick={() => setEditTab('type')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'type' ? 'bg-violetSpot text-white' : 'bg-stone-100 dark:bg-white/10'}`}>Type details</button>
          <button onClick={() => setEditTab('seats')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'seats' ? 'bg-violetSpot text-white' : 'bg-stone-100 dark:bg-white/10'}`}>Seat layout</button>
        </div>
        {editTab === 'type'
          ? <TypeDetailsForm event={editing} onSaved={(saved) => { setEditing(saved); setEvents((rows) => rows.map((row) => row.id === saved.id ? saved : row)) }} />
          : <SeatMapBuilder event={editing} />}
      </section>}
    </main>
  )
}
