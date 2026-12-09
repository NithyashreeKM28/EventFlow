import { Bell, Calendar, ChevronRight, Clock, Grid3X3, Heart, Languages, MapPin, MessageSquarePlus, Share2, ShieldAlert, Star, TrendingUp } from 'lucide-react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatDate, startingPrice } from '../components/EventCard'
import { demandForEvent, dynamicPrice, getEvent, getEventReviews, getEventShowtimes, getSeatMap, getWishlist, saveEventReview, scheduleReminder, shareEvent, toggleWishlist } from '../lib/api'
import EventHighlights from '../components/new/EventHighlights'
import EventTypeIcon, { eventTypeLabel } from '../components/new/EventTypeIcon'
import SeatMapPicker from '../components/new/SeatMapPicker'
import { formatVenueAddress } from '../components/new/EventInfoWindow'

function useCountdown(date) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const diff = Math.max(0, new Date(date).getTime() - now)
  return { days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, mins: Math.floor(diff / 60000) % 60, secs: Math.floor(diff / 1000) % 60 }
}

export default function EventDetail() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [seatMap, setSeatMap] = useState(null)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [saved, setSaved] = useState(false)
  const [reviews, setReviews] = useState([])
  const [review, setReview] = useState({ name: '', rating: 5, text: '' })
  const { scrollY } = useScroll()
  const imageY = useTransform(scrollY, [0, 600], [0, 180])

  useEffect(() => { getEvent(slug).then(async (data) => { setEvent(data); setSeatMap(await getSeatMap(data)); setSaved(getWishlist().includes(data.id)); setReviews(getEventReviews(data.id)) }) }, [slug])

  const countdown = useCountdown(event?.start_at)
  const mapUrl = useMemo(() => event ? `https://maps.google.com/maps?q=${event.venue.lat},${event.venue.lng}&z=14&output=embed` : '', [event])
  if (!event) return <div className="mx-auto max-w-7xl p-4"><div className="h-[70vh] rounded-3xl skeleton" /></div>

  const seatsLeft = event.seats_available ?? event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats - ticket.seats_booked, 0)
  const soldOut = seatsLeft <= 0
  const today = new Date(event.start_at).toDateString() === new Date().toDateString()
  const durationHours = Math.max(1, Math.round((new Date(event.end_at) - new Date(event.start_at)) / 3600000))
  const language = event.type_details?.language || 'English, Kannada'
  const rating = reviews.length ? (reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviews.length).toFixed(1) : (event.type_details?.rating || '4.6')
  const format = event.seating_mode === 'reserved_seats' ? 'Reserved seating' : event.seating_mode === 'table_reservation' ? 'Table booking' : 'General entry'
  const address = formatVenueAddress(event.venue)
  const showtimes = getEventShowtimes(event)
  const demand = demandForEvent(event)

  function submitReview(eventSubmit) {
    eventSubmit.preventDefault()
    if (!review.name.trim() || !review.text.trim()) return
    setReviews(saveEventReview(event.id, review))
    setReview({ name: '', rating: 5, text: '' })
  }

  async function shareCurrentEvent() {
    await shareEvent(event)
  }

  function remindMe() {
    scheduleReminder(event, 60)
  }

  return (
    <main className="premium-page pb-24">
      {(soldOut || event.status === 'cancelled' || today) && <div className={`px-4 py-3 text-center text-sm font-black text-white ${event.status === 'cancelled' ? 'bg-red-700' : soldOut ? 'bg-stone-800' : 'bg-accent-500'}`}>{event.status === 'cancelled' ? 'This event has been cancelled' : soldOut ? 'Sold out' : 'Happening today'}</div>}
      <section className="aurora-surface relative min-h-[58vh] overflow-hidden">
        {!imageLoaded && <div className="absolute inset-0 z-10 skeleton" />}
        <motion.img style={{ y: imageY }} onLoad={() => setImageLoaded(true)} src={event.banner_image_url} alt="" className="absolute -inset-y-16 h-[calc(100%+8rem)] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/50 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-surface dark:from-[#10051f]" />
        <div className="relative mx-auto flex min-h-[58vh] max-w-7xl items-end px-4 pb-10 text-white">
          <div className="max-w-4xl">
            <nav className="mb-4 flex flex-wrap items-center gap-1 text-[13px] font-semibold text-white/70"><Link to="/">Home</Link><ChevronRight size={14} /><Link to={`/events?category=${event.category}`}>{eventTypeLabel(event.category)}</Link><ChevronRight size={14} /><span className="text-white">{event.title}</span></nav>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-accent-500 px-4 py-2 text-sm font-bold uppercase shadow-lg shadow-accent-500/25"><EventTypeIcon category={event.category} />{eventTypeLabel(event.category)}</p>
            <h1 className="font-display text-4xl font-extrabold md:text-6xl">{event.title}</h1>
            <p className="mt-4 text-lg text-white/85">{event.venue.name}, {address}</p>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[1fr_380px]">
        <article className="space-y-8">
          <div className="grid gap-3 md:grid-cols-3">
            <Info icon={Calendar} label="Date" value={formatDate(event.start_at)} />
            <Info icon={Clock} label="Countdown" value={`${countdown.days}d ${countdown.hours}h ${countdown.mins}m ${countdown.secs}s`} />
            <Info icon={MapPin} label="Venue" value={address} />
            <Info icon={Clock} label="Duration" value={`${durationHours} hour${durationHours > 1 ? 's' : ''}`} />
            <Info icon={Languages} label="Language" value={language} />
            <Info icon={Star} label="Rating & format" value={`${rating} · ${format}`} />
          </div>
          {event.access_policy && <div className="flex gap-3 rounded-3xl border border-coralSpot/30 bg-coralSpot/10 p-5 text-coralSpot"><ShieldAlert /> <p className="font-semibold">{event.access_policy.notes || 'Eligibility rules apply for this event.'}</p></div>}
          <div className="premium-card p-6">
            <h2 className="text-2xl font-extrabold">About this event</h2>
            <p className="mt-3 text-lg leading-8 text-stone-700 dark:text-stone-300">{event.description}</p>
          </div>
          <ShowtimeCalendar showtimes={showtimes} />
          <EventHighlights event={event} />
          <Reviews reviews={reviews} review={review} setReview={setReview} onSubmit={submitReview} />
          <iframe title="venue map" src={mapUrl} className="h-80 w-full rounded-3xl border-0 shadow-card" loading="lazy" />
        </article>
        <aside className="premium-card sticky top-24 h-max p-5">
          <p className="text-sm font-bold uppercase tracking-wide text-accent-500">Tickets</p>
          <h2 className="mt-1 text-2xl font-extrabold">{startingPrice(event)}</h2>
          <button onClick={() => setSaved(toggleWishlist(event.id).includes(event.id))} className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border font-black ${saved ? 'border-red-600 bg-red-600 text-white' : 'border-black/10 bg-white text-stone-700 dark:border-white/10 dark:bg-white/10 dark:text-stone-100'}`}><Heart size={17} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved to wishlist' : 'Save to wishlist'}</button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={remindMe} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 text-sm font-black dark:bg-white/10"><Bell size={16} />Remind</button>
            <button onClick={shareCurrentEvent} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 text-sm font-black dark:bg-white/10"><Share2 size={16} />Share</button>
          </div>
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-amber-800">
            <p className="flex items-center gap-2 text-sm font-black"><TrendingUp size={16} />Demand: {demand.level}</p>
            <p className="mt-1 text-xs font-bold">{demand.surgePercent > 0 ? `Dynamic prices include up to ${Math.round(demand.surgePercent * 100)}% surge.` : 'No surge pricing right now.'}</p>
          </div>
          {seatsLeft < 30 && seatsLeft > 0 && <p className="mt-2 inline-flex rounded-full bg-amber-50 px-3 py-1 text-sm font-black text-amber-700">Limited availability · {seatsLeft} left</p>}
          {event.seating_mode !== 'none' && <button onClick={() => setShowPreview((value) => !value)} className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-brand-300/20 bg-surface-muted p-3 text-left transition hover:border-brand-500/40 dark:border-brand-700/30 dark:bg-brand-900/30"><SeatPreview seatMap={seatMap} /><span className="font-black"><Grid3X3 size={16} className="mb-1 text-brand-500" />Preview seat map</span></button>}
          {showPreview && <div className="mt-4"><SeatMapPicker seatMap={seatMap} quantity={1} selectedSeats={[]} selectedTable="" onSeatsChange={() => {}} onTableChange={() => {}} readOnly /></div>}
          <div className="mt-4 space-y-3">
            {event.ticket_types.map((ticket) => (
              <div key={ticket.id} className="rounded-2xl border border-black/10 p-3 dark:border-white/10">
                <DynamicTicketPrice ticket={ticket} event={event} />
                <p className="mt-1 text-sm text-stone-500">{ticket.perks}</p>
              </div>
            ))}
          </div>
          <Link to={`/events/${event.slug}/book`} className="mt-5 grid h-12 place-items-center rounded-xl bg-brand-500 font-bold text-white shadow-glow-brand transition hover:-translate-y-0.5">Book Now</Link>
        </aside>
      </section>
    </main>
  )
}

function Info({ icon: Icon, label, value }) {
  return <div className="premium-card p-4"><Icon className="text-brand-500" /><p className="mt-3 text-sm font-bold text-stone-500">{label}</p><p className="mt-1 font-extrabold">{value}</p></div>
}

function DynamicTicketPrice({ ticket, event }) {
  const price = dynamicPrice(ticket.price, event)
  return <div>
    <div className="flex justify-between gap-3"><strong>{ticket.name}</strong><span>{Number(price.price) === 0 ? 'Free' : `₹${price.price.toLocaleString('en-IN')}`}</span></div>
    {price.surgeAmount > 0 && <p className="mt-1 text-xs font-black text-amber-700">Surge +₹{price.surgeAmount} · {price.level} demand</p>}
  </div>
}

function ShowtimeCalendar({ showtimes }) {
  const groups = showtimes.reduce((acc, item) => {
    const key = `${item.venue_name}|${new Date(item.starts_at).toDateString()}`
    return { ...acc, [key]: [...(acc[key] || []), item] }
  }, {})
  return <section className="premium-card p-6">
    <h2 className="text-2xl font-extrabold">Showtimes by venue</h2>
    <div className="mt-4 grid gap-4">
      {Object.entries(groups).map(([key, rows]) => {
        const [venue, day] = key.split('|')
        return <div key={key} className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
          <p className="font-black">{venue}</p>
          <p className="mt-1 text-sm font-bold text-stone-500">{new Date(day).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <div className="mt-3 flex flex-wrap gap-2">{rows.map((show) => <span key={show.id} className="rounded-xl bg-stone-100 px-3 py-2 text-sm font-black dark:bg-white/10">{new Date(show.starts_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · {show.screen}</span>)}</div>
        </div>
      })}
    </div>
  </section>
}

function Reviews({ reviews, review, setReview, onSubmit }) {
  const average = reviews.length ? (reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviews.length).toFixed(1) : 'New'
  return <section className="premium-card p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-extrabold">Ratings and reviews</h2>
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-sm font-black text-amber-700"><Star size={15} fill="currentColor" />{average}</span>
    </div>
    <form onSubmit={onSubmit} className="mt-4 grid gap-3 rounded-2xl bg-stone-50 p-4 dark:bg-white/10">
      <div className="grid gap-3 md:grid-cols-[1fr_140px]">
        <input value={review.name} onChange={(event) => setReview({ ...review, name: event.target.value })} placeholder="Your name" className="premium-input" />
        <select value={review.rating} onChange={(event) => setReview({ ...review, rating: Number(event.target.value) })} className="premium-input">
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}
        </select>
      </div>
      <textarea value={review.text} onChange={(event) => setReview({ ...review, text: event.target.value })} placeholder="Share your experience" className="premium-input min-h-24 py-3" />
      <button className="inline-flex h-11 w-max items-center gap-2 rounded-xl bg-brand-500 px-4 font-black text-white"><MessageSquarePlus size={17} />Post review</button>
    </form>
    <div className="mt-4 grid gap-3">
      {reviews.map((item) => <article key={item.id} className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
        <div className="flex items-center justify-between gap-3"><strong>{item.name}</strong><span className="text-sm font-black text-amber-600">{item.rating} ★</span></div>
        <p className="mt-2 text-stone-600 dark:text-stone-300">{item.text}</p>
      </article>)}
    </div>
  </section>
}

function SeatPreview({ seatMap }) {
  if (seatMap?.mode === 'table_reservation') return <div className="relative h-20 w-20 rounded-xl bg-white dark:bg-brand-900/40">{(seatMap.tables || []).slice(0, 4).map((table, index) => <span key={table.id || index} className={`absolute grid h-5 w-5 place-items-center rounded-full text-[8px] font-black ${table.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-500'}`} style={{ left: `${18 + index * 17}%`, top: `${20 + (index % 2) * 32}%` }}>{table.table_number}</span>)}</div>
  return <div className="grid h-20 w-20 grid-cols-5 gap-1 rounded-xl bg-white p-3 dark:bg-brand-900/40">{Array.from({ length: 20 }, (_, i) => <span key={i} className={`rounded-sm ${i % 7 === 0 ? 'bg-stone-300' : 'bg-brand-400'}`} />)}</div>
}
