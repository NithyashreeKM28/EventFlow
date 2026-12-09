import { Bell, CreditCard, Crown, Download, Gift, Headphones, Heart, Home, LogOut, MapPin, Settings2, TicketCheck, User, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelBooking, createSupportTicket, getCurrentUser, getEvents, getLoyalty, getNotificationPrefs, getReminders, getStoredProfile, getSupportTickets, getWishlist, giftCards, logout, myBookings, saveNotificationPrefs, saveStoredProfile } from '../lib/api'
import { formatDate } from '../components/EventCard'
import EmptyState from '../components/new/EmptyState'
import { eventTypeLabel } from '../components/new/EventTypeIcon'
import { formatVenueAddress } from '../components/new/EventInfoWindow'

const tabs = [
  ['bookings', 'Bookings', TicketCheck],
  ['wishlist', 'Wishlist', Heart],
  ['rewards', 'Rewards', Crown],
  ['profile', 'Profile', User],
  ['notifications', 'Alerts', Bell],
  ['support', 'Support', Headphones],
]

const defaultProfile = {
  name: 'Demo User',
  email: 'user@eventspot.in',
  phone: '',
  addresses: [{ label: 'Home', value: 'Indiranagar, Bengaluru, Karnataka' }],
  cards: [{ brand: 'Visa', last4: '4242' }],
  preferences: { city: 'Bengaluru', categories: ['music', 'food'] },
}

export default function Profile() {
  const [tab, setTab] = useState('bookings')
  const [bookings, setBookings] = useState([])
  const [profile, setProfile] = useState(() => ({ ...defaultProfile, ...getStoredProfile() }))
  const [prefs, setPrefs] = useState(() => getNotificationPrefs())
  const [wishlistIds, setWishlistIds] = useState(() => getWishlist())
  const [events, setEvents] = useState([])
  const [supportTickets, setSupportTickets] = useState(() => getSupportTickets())
  const [loyalty, setLoyalty] = useState(() => getLoyalty())
  const [reminders, setReminders] = useState(() => getReminders())

  useEffect(() => {
    myBookings().then(setBookings)
    getEvents().then(setEvents)
    setLoyalty(getLoyalty())
    setReminders(getReminders())
    getCurrentUser().then((user) => setProfile((current) => saveStoredProfile({ ...current, ...user }))).catch(() => {})
  }, [])

  useEffect(() => {
    const update = () => setWishlistIds(getWishlist())
    window.addEventListener('eventspot:wishlist', update)
    return () => window.removeEventListener('eventspot:wishlist', update)
  }, [])

  const wishlistEvents = useMemo(() => events.filter((event) => wishlistIds.includes(event.id)), [events, wishlistIds])

  async function cancel(id) {
    try {
      const updated = await cancelBooking(id)
      setBookings((rows) => rows.map((booking) => booking.id === id ? updated : booking))
    } catch (error) {
      alert(error.message || 'Could not cancel booking')
    }
  }

  function raiseTicket(payload) {
    setSupportTickets([createSupportTicket(payload), ...supportTickets])
  }

  function updateProfile(next) {
    setProfile(saveStoredProfile(next))
  }

  function updatePrefs(next) {
    setPrefs(saveNotificationPrefs(next))
  }

  return (
    <main className="premium-page min-h-screen px-4 py-10 pb-24">
      <section className="mx-auto max-w-6xl">
        <div className="premium-card overflow-hidden p-0">
          <div className="aurora-surface relative overflow-hidden bg-brand-900 p-8 text-white">
            <TicketCheck size={34} className="relative text-accent-200" />
            <h1 className="relative mt-4 font-display text-4xl font-extrabold">My EventSpot</h1>
            <p className="relative mt-2 max-w-2xl text-white/75">Bookings, wishlist, addresses, saved cards, city preferences, and event reminders.</p>
          </div>
          <div className="flex gap-2 overflow-x-auto border-b border-black/10 p-3 dark:border-white/10">
            {tabs.map(([value, label, Icon]) => <button key={value} onClick={() => setTab(value)} className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-black ${tab === value ? 'bg-violetSpot text-white' : 'bg-stone-100 text-stone-600 dark:bg-white/10 dark:text-stone-200'}`}><Icon size={16} />{label}</button>)}
            <button onClick={() => { logout(); alert('Signed out on this device.') }} className="ml-auto hidden h-11 items-center gap-2 rounded-xl px-4 text-sm font-black text-red-600 md:inline-flex"><LogOut size={16} />Sign out</button>
          </div>
          <div className="p-5">
            {tab === 'bookings' && <Bookings bookings={bookings} onCancel={cancel} />}
            {tab === 'wishlist' && <Wishlist events={wishlistEvents} />}
            {tab === 'rewards' && <RewardsPanel loyalty={loyalty} reminders={reminders} />}
            {tab === 'profile' && <ProfileSettings profile={profile} onChange={updateProfile} />}
            {tab === 'notifications' && <NotificationSettings prefs={prefs} onChange={updatePrefs} />}
            {tab === 'support' && <SupportCenter tickets={supportTickets} bookings={bookings} onSubmit={raiseTicket} />}
          </div>
        </div>
      </section>
    </main>
  )
}

function Bookings({ bookings, onCancel }) {
  if (!bookings.length) return <EmptyState title="No bookings yet" message="Pick an event you love and your tickets will appear here." />
  return <div className="grid gap-4">
    {bookings.map((booking) => (
      <div key={booking.id} className="grid gap-4 rounded-2xl border border-black/10 bg-white p-4 shadow-card md:grid-cols-[150px_1fr_auto] dark:border-white/10 dark:bg-brand-900/30">
        <img src={booking.event.banner_image_url} alt="" className="h-32 w-full rounded-xl object-cover md:h-full" />
        <div className="min-w-0">
          <p className={`inline-flex rounded-full px-3 py-1 text-xs font-black uppercase ${booking.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>{booking.status}</p>
          <h2 className="mt-3 line-clamp-2 text-xl font-extrabold text-brand-900 dark:text-white">{booking.event.title}</h2>
          <p className="mt-2 text-stone-600 dark:text-stone-300">{formatDate(booking.event.start_at)} · {booking.quantity} ticket(s)</p>
          <p className="mt-1 text-sm text-stone-500">{formatVenueAddress(booking.event.venue)}</p>
        </div>
        <div className="flex items-center gap-2 md:flex-col md:justify-center">
          <Link to={`/booking/${booking.id}/ticket`} state={{ booking }} className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500 text-white shadow-glow-brand" title="View ticket"><Download size={18} /></Link>
          <button onClick={() => onCancel(booking.id)} disabled={booking.status !== 'confirmed'} className="grid h-11 w-11 place-items-center rounded-xl border border-black/10 text-red-600 disabled:opacity-40 dark:border-white/10" title="Cancel booking"><XCircle size={18} /></button>
        </div>
      </div>
    ))}
  </div>
}

function Wishlist({ events }) {
  if (!events.length) return <EmptyState title="No saved events" message="Tap the heart on events you want to revisit later." />
  return <div className="grid gap-4 md:grid-cols-2">
    {events.map((event) => <Link key={event.id} to={`/events/${event.slug}`} className="rounded-2xl border border-black/10 bg-white p-4 shadow-card dark:border-white/10 dark:bg-brand-900/30">
      <img src={event.banner_image_url} alt="" className="h-40 w-full rounded-xl object-cover" />
      <h2 className="mt-3 text-lg font-black">{event.title}</h2>
      <p className="mt-1 text-sm font-semibold text-violetSpot">{eventTypeLabel(event.category)}</p>
      <p className="mt-1 text-sm text-stone-500">{formatVenueAddress(event.venue)}</p>
    </Link>)}
  </div>
}

function RewardsPanel({ loyalty, reminders }) {
  return <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
    <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
      <h2 className="flex items-center gap-2 text-xl font-black"><Crown size={19} />Loyalty and rewards</h2>
      <div className="mt-4 rounded-2xl bg-violetSpot p-5 text-white">
        <p className="text-sm font-black uppercase tracking-[.2em] text-white/70">{loyalty.tier.name} tier</p>
        <p className="mt-2 text-4xl font-black">{loyalty.points.toLocaleString('en-IN')} pts</p>
        <p className="mt-2 text-sm font-bold text-white/75">Lifetime spend ₹{loyalty.spend.toLocaleString('en-IN')}</p>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {loyalty.tier.perks.map((perk) => <p key={perk} className="rounded-xl border border-black/10 p-3 text-sm font-black dark:border-white/10">{perk}</p>)}
      </div>
      <h3 className="mt-6 flex items-center gap-2 font-black"><Gift size={18} />Gift cards and vouchers</h3>
      <div className="mt-3 grid gap-2">{giftCards.map((card) => <p key={card.code} className="flex justify-between rounded-xl bg-stone-100 p-3 text-sm font-bold dark:bg-white/10"><span>{card.code}</span><span>₹{card.balance}</span></p>)}</div>
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
      <h2 className="flex items-center gap-2 text-xl font-black"><Bell size={19} />Push reminders</h2>
      <div className="mt-4 grid gap-3">
        {reminders.length ? reminders.map((reminder) => <article key={reminder.id} className="rounded-xl border border-black/10 p-3 dark:border-white/10">
          <p className="font-black">{reminder.title}</p>
          <p className="mt-1 text-xs font-bold text-stone-500">{new Date(reminder.fire_at).toLocaleString('en-IN')} · {reminder.status}</p>
        </article>) : <p className="rounded-xl bg-stone-100 p-4 text-sm font-bold text-stone-500 dark:bg-white/10">No reminders yet. Use Remind on an event page.</p>}
      </div>
    </section>
  </div>
}

function ProfileSettings({ profile, onChange }) {
  const [category, setCategory] = useState('')

  function addAddress() {
    onChange({ ...profile, addresses: [...(profile.addresses || []), { label: 'New address', value: 'Edit this address' }] })
  }

  function addCard() {
    onChange({ ...profile, cards: [...(profile.cards || []), { brand: 'Card', last4: '0000' }] })
  }

  function addCategory() {
    if (!category.trim()) return
    onChange({ ...profile, preferences: { ...(profile.preferences || {}), categories: [...new Set([...(profile.preferences?.categories || []), category.trim()])] } })
    setCategory('')
  }

  return <div className="grid gap-5 lg:grid-cols-2">
    <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
      <h2 className="flex items-center gap-2 text-xl font-black"><User size={19} />Personal details</h2>
      <div className="mt-4 grid gap-3">
        <input className="premium-input" value={profile.name || ''} onChange={(event) => onChange({ ...profile, name: event.target.value })} placeholder="Name" />
        <input className="premium-input" value={profile.email || ''} onChange={(event) => onChange({ ...profile, email: event.target.value })} placeholder="Email" />
        <input className="premium-input" value={profile.phone || ''} onChange={(event) => onChange({ ...profile, phone: event.target.value })} placeholder="Phone" />
      </div>
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
      <h2 className="flex items-center gap-2 text-xl font-black"><MapPin size={19} />City and preferences</h2>
      <input className="premium-input mt-4 w-full" value={profile.preferences?.city || ''} onChange={(event) => onChange({ ...profile, preferences: { ...(profile.preferences || {}), city: event.target.value } })} placeholder="Preferred city" />
      <div className="mt-3 flex gap-2">
        <input className="premium-input min-w-0 flex-1" value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Preferred category" />
        <button onClick={addCategory} className="rounded-xl bg-violetSpot px-4 font-black text-white">Add</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{(profile.preferences?.categories || []).map((item) => <span key={item} className="rounded-full bg-stone-100 px-3 py-1 text-sm font-bold dark:bg-white/10">{eventTypeLabel(item)}</span>)}</div>
    </section>
    <ListEditor icon={Home} title="Saved addresses" rows={profile.addresses || []} onAdd={addAddress} />
    <ListEditor icon={CreditCard} title="Saved cards" rows={(profile.cards || []).map((card) => ({ label: card.brand, value: `•••• ${card.last4}` }))} onAdd={addCard} />
  </div>
}

function ListEditor({ icon: Icon, title, rows, onAdd }) {
  return <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
    <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-black"><Icon size={19} />{title}</h2><button onClick={onAdd} className="rounded-xl bg-stone-100 px-3 py-2 text-sm font-black dark:bg-white/10">Add</button></div>
    <div className="mt-4 grid gap-2">{rows.map((row, index) => <p key={index} className="rounded-xl border border-black/10 p-3 text-sm font-semibold dark:border-white/10"><b>{row.label}</b><br /><span className="text-stone-500">{row.value}</span></p>)}</div>
  </section>
}

function SupportCenter({ tickets, bookings, onSubmit }) {
  const [form, setForm] = useState({ bookingId: bookings[0]?.id || '', topic: 'Booking help', message: '' })
  const faqs = [
    ['How do cancellations work?', 'Refund eligibility is calculated from the event start time and appears on eligible bookings.'],
    ['Where is my QR ticket?', 'Open any booking and tap the ticket button to view the QR and barcode e-ticket.'],
    ['Can I change seats?', 'Release the current hold before payment, then choose available seats again from the interactive map.'],
  ]

  function submit(event) {
    event.preventDefault()
    if (!form.message.trim()) return
    onSubmit(form)
    setForm({ ...form, message: '' })
  }

  return <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
    <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
      <h2 className="flex items-center gap-2 text-xl font-black"><Headphones size={19} />Help center</h2>
      <div className="mt-4 grid gap-3">
        {faqs.map(([question, answer]) => <details key={question} className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <summary className="cursor-pointer font-black">{question}</summary>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">{answer}</p>
        </details>)}
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-2xl bg-stone-50 p-4 dark:bg-white/10">
        <select value={form.bookingId} onChange={(event) => setForm({ ...form, bookingId: event.target.value })} className="premium-input">
          <option value="">General query</option>
          {bookings.map((booking) => <option key={booking.id} value={booking.id}>{booking.event.title}</option>)}
        </select>
        <select value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} className="premium-input">
          {['Booking help', 'Payment issue', 'Cancellation/refund', 'Venue entry', 'Other'].map((topic) => <option key={topic}>{topic}</option>)}
        </select>
        <textarea value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Tell support what happened" className="premium-input min-h-28 py-3" />
        <button className="h-11 rounded-xl bg-brand-500 px-4 font-black text-white">Raise ticket</button>
      </form>
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
      <h2 className="text-xl font-black">Support tickets</h2>
      <div className="mt-4 grid gap-3">
        {tickets.length ? tickets.map((ticket) => <article key={ticket.id} className="rounded-xl border border-black/10 p-3 dark:border-white/10">
          <p className="font-black">{ticket.id} · {ticket.topic}</p>
          <p className="mt-1 text-xs font-bold uppercase text-emerald-600">{ticket.status}</p>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">{ticket.message}</p>
        </article>) : <p className="rounded-xl bg-stone-100 p-4 text-sm font-bold text-stone-500 dark:bg-white/10">No support tickets yet.</p>}
      </div>
    </section>
  </div>
}

function NotificationSettings({ prefs, onChange }) {
  return <div className="grid gap-4 md:grid-cols-3">
    <Toggle icon={Bell} label="New releases" checked={prefs.newReleases} onChange={(value) => onChange({ ...prefs, newReleases: value })} />
    <Toggle icon={TicketCheck} label="Event reminders" checked={prefs.reminders} onChange={(value) => onChange({ ...prefs, reminders: value })} />
    <Toggle icon={Settings2} label="Offers" checked={prefs.offers} onChange={(value) => onChange({ ...prefs, offers: value })} />
  </div>
}

function Toggle({ icon: Icon, label, checked, onChange }) {
  return <label className="rounded-2xl bg-white p-5 shadow-card dark:bg-white/10">
    <Icon className="text-violetSpot" />
    <span className="mt-4 block text-lg font-black">{label}</span>
    <input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} className="mt-5 h-5 w-5 accent-[#534AB7]" />
  </label>
}
