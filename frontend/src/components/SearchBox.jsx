import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { demoEvents } from '../lib/sampleData'
import { getEvents } from '../lib/api'

export default function SearchBox({ compact = false }) {
  const [q, setQ] = useState('')
  const [events, setEvents] = useState(demoEvents)
  const navigate = useNavigate()
  useEffect(() => { getEvents().then(setEvents).catch(() => setEvents(demoEvents)) }, [])
  const matches = useMemo(() => {
    if (!q.trim()) return []
    return events.filter((event) => `${event.title} ${event.description} ${event.venue.name} ${event.venue.address} ${event.venue.city}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5)
  }, [events, q])

  function submit(e) {
    e.preventDefault()
    navigate(`/events?q=${encodeURIComponent(q)}`)
  }

  return (
    <form onSubmit={submit} className="relative w-full">
      <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events, venues, artists, cities" className={`w-full rounded border border-black/10 bg-white pl-12 pr-4 font-medium outline-none ring-violetSpot/20 focus:ring-4 dark:border-white/10 dark:bg-[#211f2a] ${compact ? 'h-11' : 'h-14'}`} />
      {matches.length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-lg border border-black/10 bg-white shadow-soft dark:border-white/10 dark:bg-[#211f2a]">
          {matches.map((event) => (
            <button key={event.slug} type="button" onClick={() => navigate(`/events/${event.slug}`)} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-stone-50 dark:hover:bg-white/10">
              <span className="font-semibold">{event.title}</span>
              <span className="text-sm text-stone-500">{event.venue.city}</span>
            </button>
          ))}
        </div>
      )}
    </form>
  )
}
