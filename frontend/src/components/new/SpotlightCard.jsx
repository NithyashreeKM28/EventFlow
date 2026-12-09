import { Calendar, MapPin } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { formatDate, startingPrice } from '../EventCard'
import EventTypeIcon, { eventTypeColor, eventTypeLabel } from './EventTypeIcon'

export default function SpotlightCard({ event, large = false }) {
  const total = event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats, 0)
  const left = event.seats_available ?? event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats - ticket.seats_booked, 0)
  return <motion.article whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className={`${large ? 'h-[520px] w-full' : 'h-[420px] w-[320px] shrink-0'} group relative overflow-hidden rounded-3xl bg-white shadow-card hover:shadow-card-hover dark:bg-brand-900/20`}>
    <Link to={`/events/${event.slug}`} className="flex h-full flex-col">
      <div className="relative h-[60%] overflow-hidden"><motion.img whileHover={{ scale: 1.03 }} src={event.banner_image_url} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-brand-900/60 via-transparent to-transparent" />{total && left / total < .15 && <span className="absolute -right-10 top-5 rotate-45 bg-red-600 px-12 py-1 text-[10px] font-black uppercase tracking-wider text-white">Selling fast</span>}</div>
      <div className="flex flex-1 flex-col p-5">
        <span style={{ color: eventTypeColor(event.category), backgroundColor: `${eventTypeColor(event.category)}14` }} className="inline-flex w-max items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-black"><EventTypeIcon category={event.category} size={13} />{eventTypeLabel(event.category)}</span>
        <h3 className="mt-3 line-clamp-2 text-[17px] font-medium leading-snug text-brand-900 dark:text-white">{event.title}</h3>
        <div className="mt-auto flex items-end justify-between gap-3"><div className="space-y-1 text-[13px] text-stone-500"><p className="flex items-center gap-1.5"><Calendar size={14} />{formatDate(event.start_at)}</p><p className="flex items-center gap-1.5"><MapPin size={14} />{event.venue.name}</p></div><span className={`shrink-0 text-sm font-black ${startingPrice(event) === 'Free' ? 'text-emerald-600' : 'text-accent-500'}`}>{startingPrice(event)}</span></div>
      </div>
    </Link>
  </motion.article>
}
