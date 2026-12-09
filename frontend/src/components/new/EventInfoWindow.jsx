import { Armchair, MapPin, Ticket, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { startingPrice } from '../EventCard'
import EventTypeIcon, { eventTypeColor, eventTypeLabel } from './EventTypeIcon'

export default function EventInfoWindow({ event, onClose }) {
  const total = event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats, 0)
  const seatsAvailable = event.seats_available ?? event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats - ticket.seats_booked, 0)
  const tableAvailable = Number(event.tables_available || 0) > 0
  const quickFacts = getQuickFacts(event)
  const address = formatVenueAddress(event.venue)
  return <div className="absolute bottom-6 left-6 right-6 z-30 max-w-md overflow-hidden rounded-3xl bg-white shadow-soft dark:bg-[#1b1924]">
    <div className="relative">
      <img src={event.banner_image_url} alt="" className="h-36 w-full object-cover" />
      <button onClick={onClose} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"><X size={16} /></button>
    </div>
    <div className="p-5">
      <span style={{ color: eventTypeColor(event.category), backgroundColor: `${eventTypeColor(event.category)}16` }} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black"><EventTypeIcon category={event.category} size={14} />{eventTypeLabel(event.category)}</span>
      <h2 className="mt-3 text-xl font-black">{event.title}</h2>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-stone-500"><MapPin size={14} className="mt-0.5 shrink-0" /><span><b className="text-stone-700 dark:text-stone-200">{event.venue.name}</b><br />{address}</span></p>
      <p className="mt-3 text-lg font-black">{startingPrice(event)}</p>
      {event.seating_mode === 'table_reservation' && <p className={`mt-2 flex items-center gap-2 text-sm font-black ${tableAvailable ? 'text-[#0F6E56]' : 'text-[#DC2626]'}`}><Armchair size={17} />{tableAvailable ? 'Table reservation available' : 'Fully reserved'}</p>}
      {event.seating_mode === 'reserved_seats' && <div className="mt-3"><div className="flex justify-between text-xs font-bold"><span>{seatsAvailable} / {total} seats available</span><Ticket size={15} /></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200"><div className="h-full rounded-full bg-violetSpot" style={{ width: `${total ? seatsAvailable / total * 100 : 0}%` }} /></div></div>}
      {quickFacts.map((fact) => <p key={fact} className="mt-2 text-sm font-semibold text-stone-600 dark:text-stone-300">{fact}</p>)}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={`/events/${event.slug}`} className="inline-flex rounded-xl bg-violetSpot px-4 py-2.5 font-black text-white">View event</Link>
        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="inline-flex rounded-xl bg-stone-100 px-4 py-2.5 font-black text-stone-700 dark:bg-white/10 dark:text-stone-100">Directions</a>
      </div>
    </div>
  </div>
}

export function formatVenueAddress(venue = {}) {
  return [venue.address, venue.city, venue.state, venue.country].filter(Boolean).join(', ')
}

function getQuickFacts(event) {
  const summary = event.type_details_summary || {}
  if (event.category === 'musical_night' && summary.artists?.length) return [`Artists: ${summary.artists.slice(0, 3).join(', ')}`]
  if (event.category === 'institution_fest' && summary.fest_name) return [`Fest: ${summary.fest_name}${summary.days ? ` · ${summary.days} days` : ''}`]
  if (event.category === 'food_festival') return [[summary.stall_count ? `${summary.stall_count}+ stalls` : null, summary.is_cashless ? 'Cashless' : null].filter(Boolean).join(' · ')].filter(Boolean)
  if (event.category === 'sports_tournament' && summary.prize_pool != null) return [`Prize: ₹${Number(summary.prize_pool).toLocaleString('en-IN')}`]
  if (event.category === 'cafe_night' && summary.dress_code) return [`Dress code: ${summary.dress_code}`]
  return []
}
