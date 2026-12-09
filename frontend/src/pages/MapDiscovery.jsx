import { Armchair, MapPin, Search } from 'lucide-react'
import { GoogleMap, InfoWindow, Marker, useJsApiLoader } from '@react-google-maps/api'
import { useEffect, useMemo, useState } from 'react'
import EventInfoWindow, { formatVenueAddress } from '../components/new/EventInfoWindow'
import EventMapMarker, { ClusterMarker } from '../components/new/EventMapMarker'
import EventTypeIcon, { eventTypeColor, eventTypeLabel } from '../components/new/EventTypeIcon'
import { getEvents } from '../lib/api'

const mapCategories = ['music', 'tech', 'food', 'art', 'comedy', 'sports', 'college', 'networking', 'cafe_night', 'musical_night', 'institution_fest', 'open_mic', 'rooftop_party', 'food_festival', 'art_exhibition', 'sports_tournament']
const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_KEY || ''
const fallbackCenter = getStoredLocation() || { lat: 12.9716, lng: 77.5946 }
const mapContainerStyle = { width: '100%', height: '100%' }
const mapOptions = {
  clickableIcons: false,
  fullscreenControl: false,
  mapTypeControl: false,
  streetViewControl: false,
}

export default function MapDiscovery() {
  const [events, setEvents] = useState([])
  const [selected, setSelected] = useState(null)
  const [city, setCity] = useState('')
  const [category, setCategory] = useState('')
  const [expandedCluster, setExpandedCluster] = useState('')
  useEffect(() => { getEvents({ city: city.trim(), category }).then((rows) => { setEvents(rows); setSelected(rows[0] || null); setExpandedCluster('') }) }, [city, category])
  const mappedEvents = useMemo(() => events.filter(hasValidCoordinates), [events])
  const groups = useMemo(() => positionEvents(mappedEvents), [mappedEvents])
  const center = useMemo(() => getMapCenter(mappedEvents), [mappedEvents])

  return (
    <main className="grid min-h-[calc(100vh-66px)] pb-14 lg:grid-cols-[390px_1fr] lg:pb-0">
      <aside className="z-10 border-r border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#1b1924]">
        <h1 className="text-3xl font-extrabold">Map discovery</h1>
        <label className="mt-4 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 shadow-card dark:bg-brand-900/30"><MapPin className="text-brand-500" size={19} /><input value={city} onChange={(event) => setCity(event.target.value)} placeholder="All cities" className="min-w-0 flex-1 bg-transparent font-semibold outline-none" /><Search size={18} className="text-stone-400" /></label>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          <button onClick={() => setCategory('')} className={`rounded-full px-3 py-2 text-xs font-black ${!category ? 'bg-violetSpot text-white' : 'bg-stone-100 dark:bg-white/10'}`}>All</button>
          {mapCategories.map((value) => <button title={eventTypeLabel(value)} key={value} onClick={() => setCategory(value)} className={`grid min-w-9 place-items-center rounded-full px-3 py-2 ${category === value ? 'bg-violetSpot text-white' : 'bg-stone-100 dark:bg-white/10'}`}><EventTypeIcon category={value} size={16} /></button>)}
        </div>
        <div className="mt-4 space-y-3">
          {events.map((event) => <SidebarCard key={event.id} event={event} selected={selected?.id === event.id} onClick={() => setSelected(event)} />)}
          {!events.length && <p className="rounded-2xl bg-stone-100 p-4 text-sm font-semibold text-stone-500 dark:bg-white/5">No events found in this area.</p>}
        </div>
      </aside>
      <section className="relative min-h-[70vh] overflow-hidden bg-[#dcebdc] dark:bg-[#1c2a24]">
        {googleMapsKey
          ? <GoogleMapLoader events={mappedEvents} selected={selected} center={center} groups={groups} expandedCluster={expandedCluster} onExpand={(key, event) => { setExpandedCluster(key); setSelected(event) }} onSelect={setSelected} />
          : <FallbackEventMap groups={groups} selected={selected} expandedCluster={expandedCluster} onExpand={(key, event) => { setExpandedCluster(key); setSelected(event) }} onSelect={setSelected} />}
        {!mappedEvents.length && events.length > 0 && <p className="absolute left-6 top-6 z-20 max-w-sm rounded-2xl bg-white p-4 text-sm font-bold text-stone-600 shadow-card dark:bg-[#1b1924] dark:text-stone-200">These events need valid venue latitude and longitude before they can be placed on the map.</p>}
        {selected && !googleMapsKey && <EventInfoWindow event={selected} onClose={() => setSelected(null)} />}
      </section>
    </main>
  )
}

function SidebarCard({ event, selected, onClick }) {
  const total = event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats, 0)
  const seatsAvailable = event.seats_available ?? event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats - ticket.seats_booked, 0)
  const ratio = total ? seatsAvailable / total : 0
  const seatTone = ratio < 0.05 ? 'text-red-600' : ratio < 0.2 ? 'text-amber-600' : 'text-stone-500'
  return <button onClick={onClick} className={`w-full rounded-2xl border bg-white p-4 text-left shadow-card transition hover:shadow-card-hover dark:bg-brand-900/20 ${selected ? 'border-brand-500 ring-4 ring-brand-500/15' : 'border-black/10 hover:border-brand-300 dark:border-brand-700/30'}`}>
    <div className="flex items-start justify-between gap-3"><strong className="leading-tight">{event.title}</strong><span style={{ color: eventTypeColor(event.category), backgroundColor: `${eventTypeColor(event.category)}16` }} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-black"><EventTypeIcon category={event.category} size={12} />{eventTypeLabel(event.category)}</span></div>
    <p className="mt-1 text-sm font-semibold text-stone-600 dark:text-stone-300">{event.venue.name}</p>
    <p className="mt-1 text-xs leading-relaxed text-stone-500">{formatVenueAddress(event.venue)}</p>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {event.seating_mode === 'table_reservation' && <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black ${event.tables_available > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}><Armchair size={13} />{event.tables_available > 0 ? 'Table booking' : 'Fully reserved'}</span>}
      <span className={`text-xs font-black ${seatTone}`}>{seatsAvailable} seats left</span>
    </div>
  </button>
}

function GoogleMapLoader({ events, selected, center, groups, expandedCluster, onExpand, onSelect }) {
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: googleMapsKey, id: 'eventspot-google-map' })

  if (!isLoaded || loadError) {
    return <>
      <FallbackEventMap groups={groups} selected={selected} expandedCluster={expandedCluster} onExpand={onExpand} onSelect={onSelect} />
      {selected && <EventInfoWindow event={selected} onClose={() => onSelect(null)} />}
      {!isLoaded && !loadError && <p className="absolute left-6 top-6 z-20 rounded-2xl bg-white p-4 text-sm font-bold text-stone-600 shadow-card dark:bg-[#1b1924] dark:text-stone-200">Loading map...</p>}
    </>
  }

  return <GoogleEventMap events={events} selected={selected} center={center} onSelect={onSelect} />
}

function GoogleEventMap({ events, selected, center, onSelect }) {
  return <GoogleMap mapContainerStyle={mapContainerStyle} center={center} zoom={events.length > 1 ? 11 : 14} options={mapOptions}>
    {events.map((event) => (
      <Marker
        key={event.id}
        position={{ lat: Number(event.venue.lat), lng: Number(event.venue.lng) }}
        title={`${event.title} - ${formatVenueAddress(event.venue)}`}
        onClick={() => onSelect(event)}
      />
    ))}
    {selected && hasValidCoordinates(selected) && (
      <InfoWindow position={{ lat: Number(selected.venue.lat), lng: Number(selected.venue.lng) }} onCloseClick={() => onSelect(null)}>
        <div className="max-w-xs font-sans text-stone-800">
          <p className="text-sm font-black">{selected.title}</p>
          <p className="mt-1 font-semibold">{selected.venue.name}</p>
          <p className="mt-1 text-xs leading-relaxed">{formatVenueAddress(selected.venue)}</p>
          <a className="mt-2 inline-block text-xs font-black text-[#534AB7]" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatVenueAddress(selected.venue))}`} target="_blank" rel="noreferrer">Open in Google Maps</a>
        </div>
      </InfoWindow>
    )}
  </GoogleMap>
}

function FallbackEventMap({ groups, selected, expandedCluster, onExpand, onSelect }) {
  return <>
    <div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'linear-gradient(#ffffff66 1px, transparent 1px), linear-gradient(90deg, #ffffff66 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
    <div className="absolute left-1/2 top-1/2 h-[58%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand-400/40 bg-brand-500/[.08]" />
    {groups.map((group) => {
      const style = { left: `${group.x}%`, top: `${group.y}%` }
      if (group.events.length > 1 && expandedCluster !== group.key) {
        return <ClusterMarker key={group.key} count={group.events.length} style={style} onClick={() => onExpand(group.key, group.events[0])} />
      }
      return group.events.map((event, index) => {
        const angle = group.events.length > 1 ? index / group.events.length * Math.PI * 2 : 0
        const offset = group.events.length > 1 ? 4.5 : 0
        return <EventMapMarker key={event.id} event={event} selected={selected?.id === event.id} onClick={() => onSelect(event)} style={{
          left: `${group.x + Math.cos(angle) * offset}%`,
          top: `${group.y + Math.sin(angle) * offset}%`,
        }} />
      })
    })}
  </>
}

function positionEvents(events) {
  if (!events.length) return []
  const latitudes = events.map((event) => Number(event.venue.lat))
  const longitudes = events.map((event) => Number(event.venue.lng))
  const minLat = Math.min(...latitudes)
  const maxLat = Math.max(...latitudes)
  const minLng = Math.min(...longitudes)
  const maxLng = Math.max(...longitudes)
  const groups = new Map()
  for (const event of events) {
    const key = `${Number(event.venue.lat).toFixed(3)}:${Number(event.venue.lng).toFixed(3)}`
    const x = maxLng === minLng ? 50 : 18 + (Number(event.venue.lng) - minLng) / (maxLng - minLng) * 64
    const y = maxLat === minLat ? 45 : 78 - (Number(event.venue.lat) - minLat) / (maxLat - minLat) * 58
    if (!groups.has(key)) groups.set(key, { key, x, y, events: [] })
    groups.get(key).events.push(event)
  }
  return [...groups.values()]
}

function hasValidCoordinates(event) {
  const lat = Number(event?.venue?.lat)
  const lng = Number(event?.venue?.lng)
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

function getMapCenter(events) {
  if (!events.length) return fallbackCenter
  return {
    lat: events.reduce((sum, event) => sum + Number(event.venue.lat), 0) / events.length,
    lng: events.reduce((sum, event) => sum + Number(event.venue.lng), 0) / events.length,
  }
}

function getStoredLocation() {
  try {
    const value = JSON.parse(localStorage.getItem('eventspot_location') || 'null')
    if (Number.isFinite(value?.lat) && Number.isFinite(value?.lng)) return value
  } catch {}
  return null
}
