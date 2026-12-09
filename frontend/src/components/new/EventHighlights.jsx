import { BadgeIndianRupee, CalendarClock, CheckCircle2, ChevronDown, ExternalLink, GlassWater, Map, Palette, ShieldAlert, Sparkles, Trophy, UsersRound, Utensils } from 'lucide-react'
import { useEffect, useState } from 'react'

const Chips = ({ values = [] }) => <div className="flex flex-wrap gap-2">{values.map((value) => <span key={value} className="rounded-full bg-violetSpot/10 px-3 py-1 text-sm font-bold text-violetSpot">{value}</span>)}</div>
const Item = ({ icon: Icon = Sparkles, label, value }) => value != null && value !== '' ? <div className="rounded-2xl border border-black/5 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5"><Icon className="text-coralSpot" size={20} /><p className="mt-3 text-xs font-bold uppercase tracking-wider text-stone-400">{label}</p><p className="mt-1 font-bold">{String(value)}</p></div> : null

export default function EventHighlights({ event }) {
  const d = event.type_details
  if (!d) return null
  let content
  switch (event.category) {
    case 'cafe_night': content = <><Item icon={Sparkles} label="Dress code" value={d.cafe_dress_code} /><Item icon={ShieldAlert} label="Minimum age" value={d.cafe_min_age && `${d.cafe_min_age}+`} /><div className="md:col-span-2"><Chips values={d.cafe_cuisine_tags} /><p className="mt-3 text-stone-600 dark:text-stone-300">{d.cafe_seating_note}</p></div></>; break
    case 'musical_night': content = <><div className="md:col-span-2"><Chips values={d.music_genre_tags} /></div>{d.music_artists?.map((artist) => <div key={artist.name} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm dark:bg-white/5">{artist.image_url && <img src={artist.image_url} className="h-16 w-16 rounded-xl object-cover" alt="" />}<div><p className="font-black">{artist.name}</p><p className="text-sm text-violetSpot">{artist.set_time}</p><p className="mt-1 text-sm text-stone-500">{artist.bio}</p></div></div>)}{d.music_has_bar && <Item icon={GlassWater} label="Venue" value="Bar available" />}{d.music_standing_zones?.map((zone) => <Item key={zone.zone} icon={UsersRound} label={zone.zone} value={`${zone.capacity} capacity${zone.price_premium ? ` · +₹${zone.price_premium}` : ''}`} />)}</>; break
    case 'institution_fest': content = <><div className="md:col-span-2 rounded-2xl bg-gradient-to-r from-violetSpot to-[#7c70d8] p-5 text-white"><p className="text-sm font-bold uppercase tracking-wider">{d.fest_college_name}</p><p className="mt-1 text-2xl font-black">{d.fest_name}</p></div>{d.fest_college_only && <Item icon={ShieldAlert} label="Access" value="College ID required" />}<Item icon={CalendarClock} label="Format" value={d.fest_is_multi_day ? 'Multi-day festival' : 'Single-day festival'} /><div className="md:col-span-2"><Schedule schedule={d.fest_schedule} /></div>{d.fest_competitions?.map((item) => <div key={item.name} className="rounded-2xl border border-black/5 bg-white p-4 dark:border-white/10 dark:bg-white/5"><Trophy className="text-coralSpot" /><p className="mt-3 font-black">{item.name}</p><p className="text-sm text-stone-500">{item.prize}</p>{item.registration_link && <a href={item.registration_link} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-violetSpot">Register <ExternalLink size={14} /></a>}</div>)}{d.fest_stall_map_url && <a href={d.fest_stall_map_url} target="_blank" rel="noreferrer" className="group relative min-h-44 overflow-hidden rounded-2xl bg-stone-100"><img src={d.fest_stall_map_url} alt="Festival stall map" className="h-44 w-full object-cover transition group-hover:scale-110" /><span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-black text-ink"><Map size={16} /> View stall map</span></a>}</>; break
    case 'open_mic': content = <><Item label="Genre" value={d.openmic_genre} /><Item icon={CalendarClock} label="Performance slot" value={d.openmic_slot_duration_min && `${d.openmic_slot_duration_min} minutes`} /><Item icon={UsersRound} label="Performer capacity" value={d.openmic_max_performers && `${d.openmic_max_performers} performer slots`} />{d.openmic_registration_link && <LinkCard href={d.openmic_registration_link} label="Sign up to perform" />}</>; break
    case 'rooftop_party': content = <><Item label="The view" value={d.rooftop_view_description} /><Item label="Dress code" value={d.rooftop_dress_code} /><Item icon={ShieldAlert} label="Weather plan" value={d.rooftop_weather_contingency} /></>; break
    case 'food_festival': content = <><div className="md:col-span-2"><Chips values={d.foodfest_cuisine_types} /></div><Item icon={Utensils} label="Food stalls" value={d.foodfest_stall_count} /><Item icon={CheckCircle2} label="Payments" value={d.foodfest_is_cashless ? 'Cashless event' : 'Cash accepted'} /><Item label="Token information" value={d.foodfest_token_info} /></>; break
    case 'art_exhibition': content = <><div className="md:col-span-2"><Chips values={[...(d.art_artist_names || []), ...(d.art_medium_types || [])]} /></div><Item icon={Palette} label="Experience" value={d.art_is_interactive ? 'Interactive exhibition' : 'Gallery exhibition'} /><Item icon={BadgeIndianRupee} label="Collection" value={d.art_for_sale ? 'Works available for sale' : null} /><Item icon={CalendarClock} label="Guided tours" value={d.art_guided_tour_times?.join(' · ')} /></>; break
    case 'sports_tournament': content = <><Item icon={Trophy} label="Sport & format" value={[d.sport_type, d.sport_format].filter(Boolean).join(' · ')} /><div className="rounded-2xl bg-coralSpot p-5 text-white"><BadgeIndianRupee /><p className="mt-3 text-xs font-bold uppercase tracking-wider text-white/70">Prize pool</p><p className="text-3xl font-black">{d.sport_prize_pool != null ? `₹${Number(d.sport_prize_pool).toLocaleString('en-IN')}` : 'To be announced'}</p></div><Item icon={UsersRound} label="Team size" value={d.sport_team_size} />{d.sport_registration_deadline && <Deadline date={d.sport_registration_deadline} />}{d.sport_live_stream_url && <LinkCard href={d.sport_live_stream_url} label="Watch live stream" />}</>; break
    default: return null
  }
  return <section><p className="eyebrow">Curated details</p><h2 className="mt-1 text-2xl font-black">Event highlights</h2><div className="mt-5 grid gap-4 md:grid-cols-2">{content}</div></section>
}

function Schedule({ schedule = [] }) {
  const [open, setOpen] = useState(0)
  if (!schedule?.length) return null
  return <div className="space-y-2">{schedule.map((day, index) => <div key={day.day || index} className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10"><button onClick={() => setOpen(open === index ? -1 : index)} className="flex w-full items-center justify-between bg-white p-4 text-left font-black dark:bg-white/5">Day {day.day || index + 1} · {day.date}<ChevronDown className={`transition ${open === index ? 'rotate-180' : ''}`} /></button>{open === index && <div className="space-y-2 p-4">{day.events?.map((item) => <div key={`${item.time}-${item.title}`} className="flex gap-4 text-sm"><b className="text-violetSpot">{item.time}</b><span>{item.title}</span></div>)}</div>}</div>)}</div>
}

function Deadline({ date }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  const diff = Math.max(0, new Date(date).getTime() - now)
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor(diff / 3600000) % 24
  return <Item icon={CalendarClock} label="Registration closes in" value={diff ? `${days}d ${hours}h` : 'Registration closed'} />
}

function LinkCard({ href, label }) {
  return <a href={href} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl bg-violetSpot p-4 font-black text-white">{label}<ExternalLink size={18} /></a>
}
