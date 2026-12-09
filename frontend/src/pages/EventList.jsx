import { Sparkles, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EventCard from '../components/EventCard'
import SearchBox from '../components/SearchBox'
import EmptyState from '../components/new/EmptyState'
import { getEvents } from '../lib/api'
import EventTypeIcon, { eventTypeLabel } from '../components/new/EventTypeIcon'

const filters = ['music', 'tech', 'food', 'art', 'comedy', 'college', 'networking', 'cafe_night', 'musical_night', 'institution_fest', 'open_mic', 'rooftop_party', 'food_festival', 'art_exhibition', 'sports_tournament']
const venueTypes = ['cafe', 'college', 'hotel', 'auditorium', 'stadium', 'outdoor', 'other']
const languages = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu']
const formats = [['', 'Any format'], ['none', 'General entry'], ['reserved_seats', 'Reserved seats'], ['table_reservation', 'Table booking']]
const maxPriceLimit = 5000

export default function EventList() {
  const [params, setParams] = useSearchParams()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)

  const filterValues = useMemo(() => ({
    category: params.get('category') || '',
    q: params.get('q') || '',
    city: params.get('city') || '',
    sort: params.get('sort') || 'date',
    date_from: params.get('date_from') || '',
    date_to: params.get('date_to') || '',
    min_price: params.get('min_price') || '',
    max_price: params.get('max_price') || '',
    venue_type: params.get('venue_type') || '',
    featured: params.get('featured') || '',
    language: params.get('language') || '',
    format: params.get('format') || '',
  }), [params])

  useEffect(() => {
    setLoading(true)
    getEvents(filterValues)
      .then(setEvents)
      .finally(() => setLoading(false))
  }, [filterValues])

  const activeCount = Object.entries(filterValues).filter(([key, value]) => value && key !== 'sort').length
  const prices = useMemo(() => events.flatMap((e) => e.ticket_types.map((t) => Number(t.price))).filter(Number.isFinite), [events])
  const currentMax = Number(filterValues.max_price || maxPriceLimit)
  const visibleEvents = useMemo(() => events.filter((event) => {
    if (filterValues.format && event.seating_mode !== filterValues.format) return false
    if (filterValues.language && !`${event.type_details?.language || 'English Kannada Hindi'}`.toLowerCase().includes(filterValues.language.toLowerCase())) return false
    return true
  }), [events, filterValues.format, filterValues.language])

  function updateFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value === '' || value === undefined || value === null) next.delete(key)
    else next.set(key, String(value))
    if (key !== 'sort') next.delete('page')
    setParams(next)
  }

  function toggleCategory(category) {
    updateFilter('category', filterValues.category === category ? '' : category)
  }

  function clearFilters() {
    const keep = new URLSearchParams()
    if (filterValues.sort && filterValues.sort !== 'date') keep.set('sort', filterValues.sort)
    setParams(keep)
  }

  return (
    <main className="premium-page min-h-screen px-4 py-8 pb-24">
      <section className="mx-auto mb-8 max-w-7xl overflow-hidden rounded-[2rem] bg-brand-900 p-1 shadow-card">
        <div className="relative overflow-hidden rounded-[1.8rem] px-6 py-10 text-white md:px-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,255,255,.25),transparent_18rem),radial-gradient(circle_at_80%_20%,rgba(255,107,74,.28),transparent_20rem)]" />
          <div className="relative grid gap-6 md:grid-cols-[1fr_300px] md:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-black uppercase tracking-[.2em] text-accent-200"><Sparkles size={14} /> Discover</p>
              <h1 className="mt-3 font-display text-4xl font-black md:text-5xl">Find your next unforgettable event</h1>
              <p className="mt-3 max-w-2xl text-white/70">Curated concerts, festivals, workshops, food trails, open mics, and premium city experiences.</p>
            </div>
            <SearchBox compact />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="premium-card h-max p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-extrabold"><SlidersHorizontal size={18} /> Filters</h2>
            {activeCount > 0 && <button onClick={clearFilters} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-black text-red-600"><X size={13} /> Clear</button>}
          </div>

          <label className="text-sm font-bold">City</label>
          <input value={filterValues.city} onChange={(event) => updateFilter('city', event.target.value)} placeholder="Bengaluru, Mysuru..." className="premium-input mt-2 h-11 w-full" />

          <label className="mt-5 block text-sm font-bold">Date range</label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input type="date" value={filterValues.date_from} onChange={(event) => updateFilter('date_from', event.target.value)} className="premium-input p-2 text-sm" />
            <input type="date" value={filterValues.date_to} onChange={(event) => updateFilter('date_to', event.target.value)} className="premium-input p-2 text-sm" />
          </div>

          <label className="mt-5 block text-sm font-bold">Max price</label>
          <div className="mt-3 rounded-2xl bg-white/70 p-3 dark:bg-white/10">
            <input type="range" min="0" max={maxPriceLimit} step="100" value={currentMax} onChange={(event) => updateFilter('max_price', event.target.value)} className="w-full accent-[#6D5DF6]" />
            <div className="mt-2 flex items-center justify-between text-xs font-black text-stone-500">
              <span>Free</span>
              <span>{currentMax >= maxPriceLimit ? 'Any price' : `Up to ₹${currentMax.toLocaleString('en-IN')}`}</span>
            </div>
          </div>

          <label className="mt-5 block text-sm font-bold">Category</label>
          <div className="mt-3 flex flex-wrap gap-2">
            {filters.map((item) => <button key={item} onClick={() => toggleCategory(item)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition ${filterValues.category === item ? 'bg-violetSpot text-white shadow-glow-brand' : 'bg-stone-100 hover:bg-white hover:shadow-card dark:bg-white/10'}`}><EventTypeIcon category={item} size={14} />{eventTypeLabel(item)}</button>)}
          </div>

          <label className="mt-5 block text-sm font-bold">Venue type</label>
          <select value={filterValues.venue_type} onChange={(event) => updateFilter('venue_type', event.target.value)} className="premium-input mt-2 h-11 w-full capitalize">
            <option value="">Any venue</option>
            {venueTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>

          <label className="mt-5 block text-sm font-bold">Language</label>
          <select value={filterValues.language} onChange={(event) => updateFilter('language', event.target.value)} className="premium-input mt-2 h-11 w-full">
            <option value="">Any language</option>
            {languages.map((language) => <option key={language} value={language}>{language}</option>)}
          </select>

          <label className="mt-5 block text-sm font-bold">Format</label>
          <select value={filterValues.format} onChange={(event) => updateFilter('format', event.target.value)} className="premium-input mt-2 h-11 w-full">
            {formats.map(([value, label]) => <option key={value || 'any'} value={value}>{label}</option>)}
          </select>

          <label className="mt-5 block text-sm font-bold">Featured</label>
          <select value={filterValues.featured} onChange={(event) => updateFilter('featured', event.target.value)} className="premium-input mt-2 h-11 w-full">
            <option value="">All events</option>
            <option value="true">Featured only</option>
            <option value="false">Non-featured</option>
          </select>
        </aside>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-stone-600 dark:text-stone-300">{loading ? 'Loading events…' : `${visibleEvents.length} events found`}</p>
              {activeCount > 0 && <p className="mt-1 text-xs font-bold text-stone-500">{activeCount} active filter{activeCount > 1 ? 's' : ''}</p>}
            </div>
            <select value={filterValues.sort} onChange={(e) => updateFilter('sort', e.target.value)} className="premium-input h-11 min-w-36 px-3 py-0">
              <option value="relevance">Relevance</option>
              <option value="date">Date</option>
              <option value="price">Price</option>
            </select>
          </div>

          {loading ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-80 rounded-3xl skeleton" />)}</div> : visibleEvents.length === 0 ? <EmptyState title="No events matched" message="Try clearing filters, changing the city, or selecting another category." /> : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visibleEvents.map((event) => <EventCard key={event.id} event={event} />)}
          </div>}
        </section>
      </div>
    </main>
  )
}
