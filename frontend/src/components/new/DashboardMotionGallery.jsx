import { Image, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

const fallbackPictures = [
  {
    title: 'Live music nights',
    category: 'premium events',
    banner_image_url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Food festivals',
    category: 'curated stalls',
    banner_image_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Rooftop experiences',
    category: 'city views',
    banner_image_url: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Campus summits',
    category: 'smart gatherings',
    banner_image_url: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1600&q=85',
  },
]

export default function DashboardMotionGallery({ events = [], portal = 'admin' }) {
  const slides = useMemo(() => {
    const eventSlides = events
      .filter((event) => event?.banner_image_url)
      .slice(0, 6)
      .map((event) => ({
        title: event.title,
        category: String(event.category || 'event').replaceAll('_', ' '),
        banner_image_url: event.banner_image_url,
      }))
    return eventSlides.length ? eventSlides : fallbackPictures
  }, [events])
  const [active, setActive] = useState(0)
  const current = slides[active % slides.length]

  useEffect(() => {
    const timer = setInterval(() => setActive((value) => (value + 1) % slides.length), 3800)
    return () => clearInterval(timer)
  }, [slides.length])

  return (
    <section className="aurora-surface relative mt-8 overflow-hidden rounded-[2rem] border border-white/40 bg-brand-900 shadow-card dark:border-white/10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,.28),transparent_20rem)]" />
      <div className="grid min-h-[310px] lg:grid-cols-[1.35fr_.65fr]">
        <div className="relative min-h-[310px] overflow-hidden">
          {slides.map((slide, index) => (
            <img
              key={`${slide.banner_image_url}-${index}`}
              src={slide.banner_image_url}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${index === active ? 'dashboard-kenburns opacity-100' : 'opacity-0'}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-brand-900/88 via-brand-900/45 to-transparent" />
          <div className="absolute bottom-0 left-0 max-w-2xl p-7 text-white">
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black uppercase tracking-[.18em] ${portal === 'admin' ? 'bg-violetSpot/85' : 'bg-teal-700/85'}`}>
              <Sparkles size={13} /> Moving spotlight
            </span>
            <h2 className="mt-4 font-display text-4xl font-black tracking-tight md:text-5xl">{current.title}</h2>
            <p className="mt-3 max-w-xl text-sm font-semibold capitalize text-white/78">{current.category} · beautiful images that keep the dashboard alive.</p>
          </div>
        </div>
        <div className="relative flex flex-col justify-between bg-white/92 p-5 backdrop-blur-xl dark:bg-[#17112c]/92">
          <div>
            <p className="eyebrow">Dashboard pictures</p>
            <h3 className="mt-2 text-2xl font-black text-brand-900 dark:text-white">A cinematic control room</h3>
            <p className="mt-2 text-sm text-stone-500">The hero image moves automatically and uses your live event banners first.</p>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {slides.slice(0, 4).map((slide, index) => (
              <button
                key={`${slide.title}-${index}`}
                onClick={() => setActive(index)}
                className={`group relative h-24 overflow-hidden rounded-2xl border text-left transition ${index === active ? 'border-violetSpot ring-4 ring-violetSpot/15' : 'border-black/10 hover:border-violetSpot/40 dark:border-white/10'}`}
              >
                <img src={slide.banner_image_url} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute bottom-2 left-2 right-2 line-clamp-1 text-xs font-black text-white">{slide.title}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs font-bold text-stone-500">
            <Image size={15} /> Auto-rotating premium event visuals
          </div>
        </div>
      </div>
    </section>
  )
}
