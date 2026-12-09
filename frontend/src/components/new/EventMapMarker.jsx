import { Armchair, X } from 'lucide-react'
import EventTypeIcon, { eventTypeColor } from './EventTypeIcon'

export default function EventMapMarker({ event, selected, style, onClick }) {
  const tablesFree = Number(event.tables_available || 0) > 0
  return <button
    aria-label={`Show ${event.title}`}
    onClick={onClick}
    className={`event-map-marker absolute ${selected ? 'is-selected' : ''}`}
    style={{ ...style, color: eventTypeColor(event.category), zIndex: selected ? 30 : 10 }}
  >
    <svg viewBox="0 0 36 48" className="h-12 w-9 overflow-visible" aria-hidden="true">
      {selected && <path d="M18 1C8.1 1 1 8.5 1 18.2 1 31 18 47 18 47s17-16 17-28.8C35 8.5 27.9 1 18 1Z" fill="none" stroke="white" strokeWidth="4" />}
      <path d="M18 2C8.7 2 2 9 2 18.2 2 30.2 18 45 18 45s16-14.8 16-26.8C34 9 27.3 2 18 2Z" fill="currentColor" />
      <circle cx="18" cy="18" r="11" fill="rgba(0,0,0,.08)" />
    </svg>
    <span className="pointer-events-none absolute left-1/2 top-[10px] -translate-x-1/2 text-white"><EventTypeIcon category={event.category} size={17} /></span>
    {event.seating_mode === 'table_reservation' && <span className={`absolute bottom-0 right-[-3px] grid h-[15px] w-[15px] place-items-center rounded-full border-[1.5px] bg-white ${tablesFree ? 'border-[#0F6E56] text-[#0F6E56]' : 'border-[#DC2626] text-[#DC2626]'}`}>{tablesFree ? <Armchair size={9} strokeWidth={3} /> : <X size={9} strokeWidth={3} />}</span>}
  </button>
}

export function ClusterMarker({ count, style, onClick }) {
  const size = count >= 50 ? 64 : count >= 10 ? 52 : 40
  return <button onClick={onClick} aria-label={`Expand ${count} events`} style={{ ...style, width: size, height: size }} className="absolute z-20 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-violetSpot text-sm font-black text-white shadow-soft">{count}</button>
}
