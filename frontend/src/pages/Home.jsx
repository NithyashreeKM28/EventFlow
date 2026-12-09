import { Calendar, ChevronDown, MapPin, Search, Sparkles, Ticket, UsersRound } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatDate, startingPrice } from '../components/EventCard'
import EventTypeIcon, { eventTypeLabel } from '../components/new/EventTypeIcon'
import SpotlightCard from '../components/new/SpotlightCard'
import { getEvents, getStoredProfile, saveStoredProfile } from '../lib/api'

const categories = ['music', 'tech', 'food', 'art', 'cafe_night', 'musical_night', 'open_mic', 'rooftop_party', 'food_festival', 'sports_tournament']
const cities = [
  ['Bengaluru', 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=700&q=80'],
  ['Mysuru', 'https://images.unsplash.com/photo-1600112356915-089abb8fc71a?auto=format&fit=crop&w=700&q=80'],
  ['Mumbai', 'https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=700&q=80'],
  ['Delhi', 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=700&q=80'],
]

export default function Home() {
  const [events, setEvents] = useState([])
  const [city, setCity] = useState(() => getStoredProfile().preferences?.city || 'Bengaluru')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [locating, setLocating] = useState(false)
  const navigate = useNavigate()

  useEffect(() => { getEvents({ sort: 'relevance' }).then(setEvents) }, [])

  const visible = useMemo(() => selectedCategory ? events.filter((event) => event.category === selectedCategory) : events, [events, selectedCategory])
  const featured = visible.filter((event) => event.is_featured).length ? visible.filter((event) => event.is_featured) : visible
  const totalSeatsLeft = events.reduce((sum, event) => sum + Number(event.seats_available ?? 0), 0)

  function search(event) {
    event.preventDefault()
    const stored = getStoredProfile()
    saveStoredProfile({ ...stored, preferences: { ...(stored.preferences || {}), city } })
    navigate(`/events?city=${encodeURIComponent(city)}`)
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      navigate('/map')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        localStorage.setItem('eventspot_location', JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }))
        setLocating(false)
        navigate('/map')
      },
      () => {
        setLocating(false)
        navigate('/map')
      },
    )
  }

  return <main className="overflow-hidden bg-surface dark:bg-[#10051f]">
    <section className="aurora-surface relative min-h-[calc(100vh-65px)] overflow-hidden">
      <video autoPlay muted loop playsInline poster={events[0]?.banner_image_url} className="absolute inset-0 h-full w-full object-cover">
        <source src="https://cdn.coverr.co/videos/coverr-people-at-a-concert-1575/1080p.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-gradient-to-r from-brand-900/85 via-brand-900/55 to-brand-900/20" />
      <div className="absolute left-10 top-16 h-64 w-64 rounded-full bg-accent-500/30 blur-3xl" />
      <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-brand-400/25 blur-3xl" />
      <div className="relative mx-auto flex min-h-[calc(100vh-65px)] max-w-7xl flex-col items-center justify-center px-4 py-16 text-center text-white">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }} className="max-w-4xl">
          <p className="mb-4 text-sm font-black uppercase tracking-[.24em] text-accent-200">Your city is alive</p>
          <h1 className="font-display text-[42px] font-extrabold leading-[1.05] md:text-[58px]">Discover events that <span className="shimmer-text">move you</span></h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/75">From intimate café nights to stadium-scale moments, find the experiences worth leaving home for.</p>
          <form onSubmit={search} className="animated-gradient-border mx-auto mt-9 flex h-14 max-w-2xl items-center rounded-2xl bg-white p-1.5 text-brand-900 shadow-card">
            <MapPin className="ml-3 shrink-0 text-brand-500" size={20} />
            <input value={city} onChange={(event) => setCity(event.target.value)} aria-label="City" className="min-w-0 flex-1 bg-transparent px-3 font-semibold outline-none" placeholder="Choose your city" />
            <span className="h-7 w-px bg-stone-200" />
            <button className="ml-2 inline-flex h-11 items-center gap-2 rounded-xl bg-accent-500 px-5 font-black text-white shadow-lg shadow-accent-500/25"><Search size={17} />Search</button>
          </form>
          <div className="mt-4 flex justify-center gap-2">
            <button onClick={detectLocation} className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur-md transition hover:bg-white/20">{locating ? 'Detecting...' : 'Near me'} →</button>
            <Link to="/events?sort=date" className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold backdrop-blur-md transition hover:bg-white/20">This weekend →</Link>
          </div>
          <div className="mx-auto mt-8 grid max-w-3xl gap-3 rounded-3xl border border-white/15 bg-white/10 p-3 text-left backdrop-blur-xl sm:grid-cols-3">
            <HeroStat icon={Sparkles} label="Curated picks" value={`${events.length || 24}+`} />
            <HeroStat icon={Ticket} label="Seats live now" value={totalSeatsLeft ? totalSeatsLeft.toLocaleString('en-IN') : '500+'} />
            <HeroStat icon={UsersRound} label="Premium venues" value="80+" />
          </div>
        </motion.div>
        <motion.a href="#spotlight" animate={{ y: [0, 7, 0] }} transition={{ repeat: Infinity, duration: 1.5 }} className="absolute bottom-7 text-white/70"><ChevronDown /></motion.a>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 py-12">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((category) => <button key={category} onClick={() => setSelectedCategory(selectedCategory === category ? '' : category)} className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border-[.5px] px-4 text-sm font-bold transition ${selectedCategory === category ? 'border-brand-500 bg-brand-500 text-white shadow-glow-brand' : 'border-brand-300/30 bg-surface-muted text-brand-700 hover:-translate-y-0.5 hover:bg-white hover:shadow-card dark:border-brand-700/30 dark:bg-brand-900/30 dark:text-brand-300'}`}><EventTypeIcon category={category} size={18} />{eventTypeLabel(category)}</button>)}
      </div>
    </section>

    <section id="spotlight" className="mx-auto max-w-7xl px-4 pb-16">
      <SectionTitle eyebrow="Spotlight" title="Featured events" link="/events" />
      <div className="mt-7 flex snap-x gap-5 overflow-x-auto pb-6">{featured.slice(0, 8).map((event) => <div key={event.id} className="snap-start"><SpotlightCard event={event} /></div>)}</div>
    </section>

    <section className="bg-surface-muted/70 py-16 dark:bg-brand-900/20">
      <div className="mx-auto max-w-7xl px-4">
        <SectionTitle eyebrow="Trending" title="What people are booking now" link="/events" />
        {visible.length > 0 && <div className="mt-7 grid gap-5 lg:grid-cols-[1.05fr_.95fr]"><SpotlightCard event={visible[0]} large /><div className="space-y-4">{visible.slice(1, 4).map((event) => <CompactEvent key={event.id} event={event} />)}</div></div>}
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 py-16">
      <SectionTitle eyebrow="Explore nearby" title="City highlights" />
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">{cities.map(([name, image]) => <Link to={`/events?city=${name}`} key={name} className="group relative h-40 overflow-hidden rounded-2xl shadow-card"><img src={image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-brand-900/55 transition group-hover:bg-brand-900/35" /><div className="absolute inset-x-0 bottom-0 p-4 text-white"><p className="text-lg font-black">{name}</p><p className="text-xs text-white/70">{events.filter((event) => event.venue.city === name).length || 'Discover'} events</p><span className="mt-2 block translate-y-2 text-sm font-bold opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">Explore →</span></div></Link>)}</div>
    </section>
  </main>
}

function SectionTitle({ eyebrow, title, link }) {
  return <div className="flex items-end justify-between"><div><p className="text-xs font-black uppercase tracking-[.2em] text-accent-500">{eyebrow}</p><h2 className="mt-1 font-display text-3xl font-extrabold text-brand-900 dark:text-white">{title}</h2></div>{link && <Link to={link} className="hidden font-bold text-brand-500 sm:block">View all →</Link>}</div>
}

function HeroStat({ icon: Icon, label, value }) {
  return <div className="rounded-2xl bg-white/12 p-4 text-white ring-1 ring-white/10">
    <Icon className="text-accent-200" size={20} />
    <p className="mt-3 text-2xl font-black">{value}</p>
    <p className="text-xs font-bold uppercase tracking-[.16em] text-white/60">{label}</p>
  </div>
}

function CompactEvent({ event }) {
  return <motion.div whileHover={{ x: 4 }}><Link to={`/events/${event.slug}`} className="flex min-h-[108px] gap-4 rounded-2xl bg-white p-3 shadow-card transition hover:shadow-card-hover dark:bg-brand-900/30"><img src={event.banner_image_url} alt="" className="h-[84px] w-24 rounded-xl object-cover" /><div className="min-w-0 flex-1 py-1"><h3 className="line-clamp-2 font-medium text-brand-900 dark:text-white">{event.title}</h3><p className="mt-2 flex items-center gap-1 text-xs text-stone-500"><Calendar size={13} />{formatDate(event.start_at)}</p><p className="mt-1 text-sm font-black text-accent-500">{startingPrice(event)}</p></div></Link></motion.div>
}
