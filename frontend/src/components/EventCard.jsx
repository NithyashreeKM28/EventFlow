import { Armchair, Building2, Calendar, Heart, MapPin } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EventTypeIcon, { eventTypeColor, eventTypeLabel } from './new/EventTypeIcon'
import { getWishlist, toggleWishlist } from '../lib/api'

export function formatDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export function startingPrice(event) {
  const price = Math.min(...event.ticket_types.map((ticket) => Number(ticket.price)))
  return price === 0 ? 'Free' : `From ₹${price.toLocaleString('en-IN')}`
}

export function availability(event) {
  const total = event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats, 0)
  const booked = event.ticket_types.reduce((sum, ticket) => sum + ticket.seats_booked, 0)
  const left = total - booked
  if (left <= 0) return ['Sold Out', 'bg-stone-800 text-white']
  if (left < total * 0.15) return ['Selling fast', 'bg-red-600 text-white']
  return ['Available', 'bg-emerald-600 text-white']
}

export default function EventCard({ event }) {
  const [saved, setSaved] = useState(() => getWishlist().includes(event.id))
  const total = event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats, 0)
  const seatsLeft = event.seats_available ?? event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats - ticket.seats_booked, 0)
  const ratio = total ? seatsLeft / total : 0

  useEffect(() => {
    const update = () => setSaved(getWishlist().includes(event.id))
    window.addEventListener('eventspot:wishlist', update)
    return () => window.removeEventListener('eventspot:wishlist', update)
  }, [event.id])

  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}>
      <article className="group relative overflow-hidden rounded-[1.4rem] border border-black/[.05] bg-surface-card p-2 shadow-card transition duration-300 hover:shadow-card-hover dark:border-brand-700/30 dark:bg-brand-900/20">
        <Link to={`/events/${event.slug}`} className="block">
          <div className="relative aspect-video overflow-hidden rounded-xl">
            <motion.img whileHover={{ scale: 1.05 }} transition={{ type: 'spring', stiffness: 300 }} src={event.banner_image_url} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900/55 via-brand-900/10 to-transparent" />
            <span style={{ color: eventTypeColor(event.category), backgroundColor: 'rgba(255,255,255,.94)' }} className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-black shadow-card"><EventTypeIcon category={event.category} size={13} />{eventTypeLabel(event.category)}</span>
            {ratio < 0.2 && <span className={`absolute right-2 top-12 rounded-full px-2.5 py-1 text-[11px] font-black text-white ${ratio < 0.05 ? 'bg-red-600' : 'bg-amber-500'}`}>{seatsLeft} seats left</span>}
            <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-black text-white backdrop-blur">{startingPrice(event)}</span>
          </div>
          <div className="space-y-2.5 px-2 pb-2 pt-3">
            {event.seating_mode === 'table_reservation' && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700"><Armchair size={13} />Table reservation</span>}
            <h3 className="line-clamp-2 text-base font-medium leading-snug text-brand-900 dark:text-white">{event.title}</h3>
            <p className="flex items-center gap-2 text-[13px] text-stone-500"><Building2 size={15} />{event.organizer_name || event.venue.name}</p>
            <p className="flex items-center gap-2 text-[13px] text-stone-500"><Calendar size={15} />{formatDate(event.start_at)}</p>
            <p className="flex items-center gap-2 text-[13px] text-stone-500"><MapPin size={15} />{event.venue.city}{event.distance_km ? ` · ${event.distance_km.toFixed(1)} km away` : ''}</p>
            <div className="flex items-end justify-between border-t border-black/[.06] pt-3 dark:border-white/10">
              <p className="font-black text-brand-500">{startingPrice(event)}</p>
              <div className="w-24 text-right"><div className="h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10"><div className={`h-full rounded-full ${ratio < .2 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.max(3, ratio * 100)}%` }} /></div><span className="mt-1 block text-[10px] font-bold text-stone-400">{seatsLeft} available</span></div>
            </div>
          </div>
        </Link>
        <button type="button" onClick={() => setSaved(toggleWishlist(event.id).includes(event.id))} className={`absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full shadow-card ${saved ? 'bg-red-600 text-white' : 'bg-white text-stone-600'}`} title={saved ? 'Remove from wishlist' : 'Save to wishlist'}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button>
      </article>
    </motion.div>
  )
}
