import { Activity, BarChart3, Bot, CalendarCheck, Cloud, Link as LinkIcon, LockKeyhole, LogOut, Network, Plus, Save, Server, ShieldAlert, ShieldCheck, Ticket, Trash2, Users, Wallet, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import DashboardMotionGallery from '../components/new/DashboardMotionGallery'
import SeatMapBuilder from '../components/new/SeatMapBuilder'
import TypeDetailsForm from '../components/new/TypeDetailsForm'
import { analyticsSnapshot, architectureServices, fraudScoreForEvent, getPortalAuth, getVenues, infrastructureStatus, partnerInventory, portalAdminEvents, portalAdminStats, portalCreateHostEvent, portalHostAnalytics, portalHostAttendees, portalHostEvents, portalLogin, portalLogout, portalRemoveEvent, portalUpdateHostTickets, thirdPartyIntegrations, updateEvent } from '../lib/api'

const portalCopy = {
  admin: {
    title: 'Admin dashboard',
    defaultEmail: 'admin@eventspot.in',
    help: 'Admins and super admins sign in here.',
  },
  host: {
    title: 'Host dashboard',
    defaultEmail: 'organizer@eventspot.in',
    help: 'Hosts sign in here to manage their own events.',
  },
}

function LoginPanel({ portal, onLogin }) {
  const copy = portalCopy[portal]
  const [email, setEmail] = useState(copy.defaultEmail)
  const [password, setPassword] = useState('EventSpot123')
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      const auth = await portalLogin(portal, email, password)
      onLogin(auth)
    } catch (exc) {
      setError(exc.message || 'Login failed')
    }
  }

  return (
    <main className="premium-page grid min-h-[70vh] place-items-center px-4 py-12">
      <form onSubmit={submit} className="premium-card animated-gradient-border w-full max-w-md p-8">
        <p className="eyebrow">{portal} login</p>
        <h1 className="mt-2 text-3xl font-black">{copy.title}</h1>
        <p className="mt-2 text-sm text-stone-500">{copy.help}</p>
        <input className="premium-input mt-6 w-full" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="premium-input mt-3 w-full" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className={`mt-5 w-full rounded-2xl px-5 py-3 font-black text-white shadow-lg ${portal === 'admin' ? 'bg-violetSpot shadow-violetSpot/20' : 'bg-emerald-700 shadow-emerald-700/20'}`}>Sign in</button>
        {error && <p className="mt-3 text-sm font-bold text-red-600">{error}</p>}
      </form>
    </main>
  )
}

function StatCard({ icon: Icon, label, value, portal }) {
  return (
    <div className="premium-card p-5">
      <Icon className={portal === 'admin' ? 'text-violetSpot' : 'text-emerald-700'} />
      <p className="mt-4 text-sm font-bold text-stone-500">{label}</p>
      <p className="text-3xl font-black">{value ?? '-'}</p>
    </div>
  )
}

function BasicDetailsForm({ event, portal, onSaved }) {
  const [values, setValues] = useState({
    title: event.title || '',
    description: event.description || '',
    banner_image_url: event.banner_image_url || '',
    is_featured: Boolean(event.is_featured),
    start_at: event.start_at ? event.start_at.slice(0, 16) : '',
    end_at: event.end_at ? event.end_at.slice(0, 16) : '',
  })
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  function setField(key, value) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function submit(submitEvent) {
    submitEvent.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const saved = await updateEvent(event.id, {
        ...values,
        start_at: values.start_at ? new Date(values.start_at).toISOString() : undefined,
        end_at: values.end_at ? new Date(values.end_at).toISOString() : undefined,
      }, portal)
      setMessage('Saved successfully')
      onSaved?.(saved)
    } catch (error) {
      setMessage(error.message || 'Could not save event')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <label className="text-sm font-bold">Title<input value={values.title} onChange={(e) => setField('title', e.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
      <label className="text-sm font-bold">Banner image URL<input value={values.banner_image_url} onChange={(e) => setField('banner_image_url', e.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
      <label className="text-sm font-bold">Start time<input type="datetime-local" value={values.start_at} onChange={(e) => setField('start_at', e.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
      <label className="text-sm font-bold">End time<input type="datetime-local" value={values.end_at} onChange={(e) => setField('end_at', e.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
      <label className="md:col-span-2 text-sm font-bold">Description<textarea rows={4} value={values.description} onChange={(e) => setField('description', e.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
      {portal === 'admin' && <label className="flex items-center gap-3 rounded-xl border border-black/10 p-4 font-bold dark:border-white/10"><input type="checkbox" checked={values.is_featured} onChange={(e) => setField('is_featured', e.target.checked)} className="h-5 w-5 accent-[#534AB7]" /> Featured event</label>}
      <div className="md:col-span-2 flex items-center gap-3">
        <button disabled={saving} className={`rounded-xl px-5 py-3 font-black text-white disabled:opacity-60 ${portal === 'admin' ? 'bg-violetSpot' : 'bg-emerald-700'}`}>{saving ? 'Saving…' : 'Save basic details'}</button>
        {message && <span className="text-sm font-bold text-stone-500">{message}</span>}
      </div>
    </form>
  )
}

const eventCategories = ['music', 'tech', 'food', 'art', 'comedy', 'sports', 'college', 'networking', 'other', 'cafe_night', 'musical_night', 'institution_fest', 'open_mic', 'rooftop_party', 'food_festival', 'art_exhibition', 'sports_tournament']

function CreateEventForm({ onCreated, onClose }) {
  const [venues, setVenues] = useState([])
  const [saving, setSaving] = useState(false)
  const [slugEdited, setSlugEdited] = useState(false)
  const [error, setError] = useState('')
  const [values, setValues] = useState({
    title: '', slug: '', description: '', venue_id: '', category: 'other',
    start_at: '', end_at: '', banner_image_url: '', seating_mode: 'none',
    ticket_name: 'General', ticket_price: 0, ticket_capacity: 100, ticket_max: 6,
  })
  useEffect(() => {
    getVenues().then((rows) => {
      setVenues(rows)
      if (rows[0]) setValues((current) => ({ ...current, venue_id: current.venue_id || rows[0].id }))
    }).catch((error) => toast.error(error.message))
  }, [])
  function setField(key, value) {
    setValues((current) => ({
      ...current,
      [key]: value,
      ...(key === 'title' && !slugEdited ? { slug: value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') } : {}),
    }))
  }
  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!values.venue_id) return setError('Select a venue before creating the event')
    if (!values.start_at || !values.end_at) return setError('Enter both the start and end time')
    if (new Date(values.end_at) <= new Date(values.start_at)) return setError('End time must be after start time')
    setSaving(true)
    try {
      const created = await portalCreateHostEvent({
        title: values.title,
        slug: values.slug,
        description: values.description,
        venue_id: values.venue_id,
        category: values.category,
        start_at: new Date(values.start_at).toISOString(),
        end_at: new Date(values.end_at).toISOString(),
        banner_image_url: values.banner_image_url,
        seating_mode: values.seating_mode,
        ticket_types: [{
          name: values.ticket_name,
          price: Number(values.ticket_price),
          total_seats: Number(values.ticket_capacity),
          max_per_user: Number(values.ticket_max),
          perks: '',
        }],
      })
      toast.success('Event created')
      onCreated(created)
    } catch (error) {
      setError(error.message)
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }
  return <section className="premium-card mt-8 p-6">
    <div className="mb-6 flex items-center justify-between"><div><p className="eyebrow">Host tools</p><h2 className="text-2xl font-black">Add an event</h2></div><button onClick={onClose} className="rounded-xl border p-2"><X /></button></div>
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <PortalField label="Title" value={values.title} onChange={(value) => setField('title', value)} required />
      <PortalField label="URL slug" value={values.slug} onChange={(value) => { setSlugEdited(true); setField('slug', value.toLowerCase().replace(/[^a-z0-9-]/g, '')) }} required />
      <label className="text-sm font-bold">Venue<select required value={values.venue_id} onChange={(e) => setField('venue_id', e.target.value)} className="premium-input mt-2 w-full text-ink">{venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name} · {venue.city}</option>)}</select></label>
      <label className="text-sm font-bold">Category<select value={values.category} onChange={(e) => setField('category', e.target.value)} className="premium-input mt-2 w-full text-ink">{eventCategories.map((category) => <option key={category} value={category}>{category.replaceAll('_', ' ')}</option>)}</select></label>
      <PortalField label="Start time" type="datetime-local" value={values.start_at} onChange={(value) => setField('start_at', value)} required />
      <PortalField label="End time" type="datetime-local" value={values.end_at} onChange={(value) => setField('end_at', value)} required />
      <div className="md:col-span-2"><PortalField label="Banner image URL" type="url" value={values.banner_image_url} onChange={(value) => setField('banner_image_url', value)} required /></div>
      <label className="md:col-span-2 text-sm font-bold">Description<textarea required rows={4} value={values.description} onChange={(e) => setField('description', e.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
      <div className="md:col-span-2 rounded-2xl bg-stone-50 p-4 dark:bg-white/5"><h3 className="font-black">First ticket type</h3><div className="mt-3 grid gap-3 md:grid-cols-4">
        <PortalField label="Name" value={values.ticket_name} onChange={(value) => setField('ticket_name', value)} required />
        <PortalField label="Price (₹)" type="number" min="0" value={values.ticket_price} onChange={(value) => setField('ticket_price', value)} required />
        <PortalField label="Capacity" type="number" min="1" value={values.ticket_capacity} onChange={(value) => setField('ticket_capacity', value)} required />
        <PortalField label="Max/person" type="number" min="1" max="10" value={values.ticket_max} onChange={(value) => setField('ticket_max', value)} required />
      </div></div>
      <label className="text-sm font-bold">Admission type<select value={values.seating_mode} onChange={(e) => setField('seating_mode', e.target.value)} className="premium-input mt-2 w-full text-ink"><option value="none">General admission</option><option value="reserved_seats">Reserved seats</option><option value="table_reservation">Table reservation</option></select></label>
      {error && <p className="md:col-span-2 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
      {!venues.length && <p className="md:col-span-2 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-800">No venues are available. Ask an administrator to add a venue first.</p>}
      <div className="md:col-span-2"><button type="submit" disabled={saving || !venues.length} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-black text-white disabled:opacity-50"><Plus size={18} />{saving ? 'Creating…' : 'Create event'}</button></div>
    </form>
  </section>
}

function TicketManager({ event, onSaved }) {
  const [tickets, setTickets] = useState(() => event.ticket_types.map((ticket) => ({ ...ticket })))
  const [saving, setSaving] = useState(false)
  function update(index, key, value) {
    setTickets((current) => current.map((ticket, ticketIndex) => ticketIndex === index ? { ...ticket, [key]: value } : ticket))
  }
  async function save() {
    if (!tickets.length) return toast.error('Add at least one ticket type')
    setSaving(true)
    try {
      const saved = await portalUpdateHostTickets(event.id, tickets.map((ticket) => ({
        id: ticket.id?.startsWith('new-') ? null : ticket.id,
        name: ticket.name,
        price: Number(ticket.price),
        total_seats: Number(ticket.total_seats),
        max_per_user: Number(ticket.max_per_user),
        perks: ticket.perks || '',
      })))
      toast.success('Tickets updated')
      setTickets(saved.ticket_types)
      onSaved(saved)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }
  return <div className="space-y-3">
    {tickets.map((ticket, index) => <div key={ticket.id || index} className="grid gap-3 rounded-2xl bg-stone-50 p-4 md:grid-cols-[1.2fr_1fr_1fr_1fr_auto] dark:bg-white/5">
      <PortalField label="Name" value={ticket.name} onChange={(value) => update(index, 'name', value)} />
      <PortalField label="Price (₹)" type="number" min="0" value={ticket.price} onChange={(value) => update(index, 'price', value)} />
      <PortalField label="Capacity" type="number" min={Math.max(1, ticket.seats_booked || 0)} value={ticket.total_seats} onChange={(value) => update(index, 'total_seats', value)} />
      <PortalField label="Max/person" type="number" min="1" max="10" value={ticket.max_per_user} onChange={(value) => update(index, 'max_per_user', value)} />
      <button aria-label="Remove ticket type" onClick={() => setTickets((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="mt-6 text-red-600"><Trash2 size={18} /></button>
    </div>)}
    <div className="flex gap-3"><button onClick={() => setTickets((current) => [...current, { id: `new-${Date.now()}`, name: 'General', price: 0, total_seats: 100, seats_booked: 0, max_per_user: 6, perks: '' }])} className="builder-action"><Plus size={16} /> Add ticket type</button><button disabled={saving} onClick={save} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-black text-white"><Save size={17} /> Save tickets</button></div>
  </div>
}

function ActivityPanel({ event }) {
  const [data, setData] = useState(null)
  useEffect(() => { portalHostAttendees(event.id).then(setData).catch((error) => toast.error(error.message)) }, [event.id])
  const attendees = data?.attendees || []
  return <div><div className="mb-4 grid gap-3 sm:grid-cols-3"><StatCard portal="host" icon={Ticket} label="Bookings" value={attendees.length} /><StatCard portal="host" icon={Users} label="Tickets sold" value={attendees.reduce((sum, attendee) => sum + attendee.quantity, 0)} /><StatCard portal="host" icon={Activity} label="Checked in" value={attendees.filter((attendee) => attendee.status === 'used').length} /></div>
    <div className="overflow-x-auto rounded-2xl border border-black/10"><table className="w-full text-left text-sm"><thead><tr className="bg-stone-50"><th className="p-3">Attendee</th><th className="p-3">Ticket</th><th className="p-3">Qty</th><th className="p-3">Status</th></tr></thead><tbody>{attendees.map((attendee) => <tr key={attendee.booking_id} className="border-t"><td className="p-3"><b>{attendee.name}</b><br /><span className="text-xs text-stone-500">{attendee.email}</span></td><td className="p-3">{attendee.ticket_type}</td><td className="p-3">{attendee.quantity}</td><td className="p-3 capitalize">{attendee.status}</td></tr>)}</tbody></table>{!attendees.length && <p className="p-5 text-sm text-stone-500">No bookings yet.</p>}</div>
  </div>
}

function SensitiveOpsPanel({ portal, events }) {
  if (!events.length) return null
  const analytics = analyticsSnapshot(events)
  const infra = infrastructureStatus()
  const inventory = partnerInventory(events)
  return <section className="mt-8 grid gap-6 lg:grid-cols-2">
    <div className="premium-card p-5">
      <h2 className="flex items-center gap-2 text-2xl font-black"><BarChart3 size={22} />{portal === 'admin' ? 'Platform analytics' : 'Organizer analytics'}</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <OpsStat label="Revenue" value={`₹${analytics.revenue.toLocaleString('en-IN')}`} />
        <OpsStat label="Sold" value={analytics.sold.toLocaleString('en-IN')} />
        <OpsStat label="Occupancy" value={`${analytics.occupancy}%`} />
        <OpsStat label="Refunds" value={`${analytics.refundRate}%`} />
      </div>
      <div className="mt-5 overflow-x-auto rounded-2xl border border-black/10 dark:border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-100 dark:bg-white/10"><tr><th className="p-3">Event</th><th className="p-3">Inventory</th><th className="p-3">Demand</th><th className="p-3">Revenue</th></tr></thead>
          <tbody>{inventory.slice(0, 8).map((row) => <tr key={row.event.id} className="border-t border-black/10 dark:border-white/10"><td className="p-3 font-bold">{row.event.title}</td><td className="p-3">{row.inventory_left}</td><td className="p-3 capitalize">{row.demand.level}</td><td className="p-3">₹{row.revenue.toLocaleString('en-IN')}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
    {portal === 'admin' ? <AdminSecurityPanel events={events} infra={infra} /> : <HostInventoryPanel inventory={inventory} />}
  </section>
}

function AdminSecurityPanel({ events, infra }) {
  return <div className="premium-card p-5">
    <h2 className="flex items-center gap-2 text-2xl font-black"><ShieldAlert size={22} />Fraud, integrations, and infrastructure</h2>
    <div className="mt-4 grid gap-3">
      {events.slice(0, 3).map((event) => {
        const fraud = fraudScoreForEvent(event)
        return <div key={event.id} className="rounded-xl border border-black/10 p-3 dark:border-white/10"><p className="flex items-center justify-between gap-3 font-black"><span><Bot className="mr-2 inline" size={16} />{event.title}</span><span className={fraud.risk === 'high' ? 'text-red-600' : fraud.risk === 'medium' ? 'text-amber-600' : 'text-emerald-600'}>{fraud.score}/100</span></p></div>
      })}
    </div>
    <div className="mt-4 grid gap-2 md:grid-cols-2">
      {thirdPartyIntegrations.map((item) => <p key={item.id} className="rounded-xl bg-stone-100 p-3 text-xs font-black dark:bg-white/10"><LinkIcon className="mr-1 inline" size={14} />{item.name}: {item.status}</p>)}
    </div>
    <div className="mt-4 grid gap-2 md:grid-cols-2">
      <OpsStat icon={Cloud} label="CDN hit" value={`${infra.cdnHitRate}%`} />
      <OpsStat icon={Network} label="Load balancers" value={infra.loadBalancers} />
      <OpsStat icon={Server} label="API replicas" value={infra.apiReplicas} />
      <OpsStat icon={Zap} label="Queue depth" value={infra.queueDepth.toLocaleString('en-IN')} />
    </div>
    <details className="mt-4 rounded-xl border border-black/10 p-3 dark:border-white/10">
      <summary className="cursor-pointer font-black"><LockKeyhole className="mr-2 inline" size={16} />Microservices and RBAC internals</summary>
      <div className="mt-3 grid gap-2 md:grid-cols-2">{architectureServices.map(([name, desc]) => <p key={name} className="rounded-lg bg-stone-100 p-2 text-xs font-bold dark:bg-white/10"><b>{name}</b><br />{desc}</p>)}</div>
    </details>
  </div>
}

function HostInventoryPanel({ inventory }) {
  return <div className="premium-card p-5">
    <h2 className="flex items-center gap-2 text-2xl font-black"><Ticket size={22} />Venue inventory controls</h2>
    <div className="mt-4 grid gap-3">
      {inventory.slice(0, 6).map((row) => <div key={row.event.id} className="rounded-xl border border-black/10 p-3 dark:border-white/10">
        <p className="font-black">{row.event.title}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.max(4, row.demand.ratio * 100)}%` }} /></div>
        <p className="mt-2 text-xs font-bold text-stone-500">{row.inventory_left} seats left · demand {row.demand.level}</p>
      </div>)}
    </div>
  </div>
}

function OpsStat({ icon: Icon, label, value }) {
  return <div className="rounded-2xl bg-stone-100 p-3 dark:bg-white/10">{Icon && <Icon className="text-violetSpot" size={17} />}<p className="text-xs font-black uppercase tracking-[.14em] text-stone-500">{label}</p><p className="mt-1 text-xl font-black">{value}</p></div>
}

function PortalField({ label, value, onChange, type = 'text', ...props }) {
  return <label className="text-sm font-bold">{label}<input {...props} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="premium-input mt-2 w-full text-ink" /></label>
}

export default function PortalDashboard({ portal }) {
  const [auth, setAuth] = useState(() => getPortalAuth(portal))
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState([])
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [removingId, setRemovingId] = useState('')
  const [editTab, setEditTab] = useState('basic')
  const editorRef = useRef(null)
  const copy = portalCopy[portal]

  useEffect(() => {
    setAuth(getPortalAuth(portal))
    setStats(null)
    setEvents([])
    setEditing(null)
  }, [portal])

  useEffect(() => {
    if (!auth) return
    if (portal === 'admin') {
      portalAdminStats().then(setStats).catch((error) => toast.error(error.message))
      portalAdminEvents().then(setEvents).catch((error) => toast.error(error.message))
    } else {
      portalHostAnalytics().then(setStats).catch((error) => toast.error(error.message))
      portalHostEvents().then(setEvents).catch((error) => toast.error(error.message))
    }
  }, [auth, portal])

  useEffect(() => {
    if (editing) editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [editing])

  const cards = useMemo(() => {
    if (portal === 'admin') {
      return [
        ['Events', stats?.total_events, CalendarCheck],
        ['Bookings', stats?.total_bookings, BarChart3],
        ['Revenue', `₹${Number(stats?.revenue || 0).toLocaleString('en-IN')}`, Wallet],
        ['Users', stats?.total_users, Users],
      ]
    }
    return [
      ['My events', stats?.events ?? events.length, CalendarCheck],
      ['Active events', stats?.active_events, Activity],
      ['Tickets sold', stats?.attendees ?? stats?.bookings, Ticket],
      ['Revenue', `₹${Number(stats?.revenue || 0).toLocaleString('en-IN')}`, Wallet],
    ]
  }, [auth, events.length, portal, stats])

  async function removeEvent(event) {
    if (!window.confirm(`Remove "${event.title}" from public listings? Existing booking and revenue history will be kept.`)) return
    setRemovingId(event.id)
    try {
      await portalRemoveEvent(portal, event.id)
      setEvents((rows) => rows.map((row) => row.id === event.id ? { ...row, status: 'cancelled', is_featured: false } : row))
      if (editing?.id === event.id) setEditing(null)
      toast.success('Event removed from public listings')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setRemovingId('')
    }
  }

  if (!auth) return <LoginPanel portal={portal} onLogin={setAuth} />

  return (
    <main className="premium-page mx-auto max-w-7xl px-4 py-10 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{portal === 'admin' ? 'Admin access' : 'Host access'}</p>
          <h1 className="text-4xl font-black">{copy.title}</h1>
          <p className="mt-2 text-sm text-stone-500">Signed in as {auth.user?.email}</p>
        </div>
        <div className="flex gap-2">
          {portal === 'host' && <button onClick={() => { setCreating(true); setEditing(null) }} className="flex items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2 font-bold text-white"><Plus size={18} /> Add event</button>}
          <button onClick={() => { portalLogout(portal); setAuth(null) }} className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-4 py-2 font-bold shadow-card dark:border-white/10 dark:bg-white/10"><LogOut size={18} /> Logout</button>
        </div>
      </div>

      <DashboardMotionGallery events={events} portal={portal} />

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {cards.map(([label, value, Icon]) => <StatCard key={label} icon={Icon} label={label} value={value} portal={portal} />)}
      </div>

      <SensitiveOpsPanel portal={portal} events={events} />

      {portal === 'host' && creating && <CreateEventForm onClose={() => setCreating(false)} onCreated={(created) => { setEvents((rows) => [created, ...rows]); setCreating(false); setEditing(created); setEditTab('basic') }} />}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="premium-card overflow-hidden p-0">
          <div className="border-b border-black/10 p-4 font-black dark:border-white/10">{portal === 'admin' ? 'All events' : 'My events'}</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody>{events.map((event) => (
                <tr key={event.id} className="border-b border-black/5 dark:border-white/5">
                  <td className="p-4 font-bold">{event.title}</td>
                  <td className="p-4 capitalize">{String(event.category).replaceAll('_', ' ')}</td>
                  <td className="p-4"><span className={`rounded px-2 py-1 text-xs font-bold text-white ${event.status === 'cancelled' ? 'bg-stone-500' : portal === 'admin' ? 'bg-violetSpot' : 'bg-emerald-700'}`}>{event.status}</span></td>
                  <td className="p-4 text-right"><div className="flex justify-end gap-2">
                    <button onClick={() => { setCreating(false); setEditing(event); setEditTab('basic') }} className={`rounded-xl px-3 py-2 font-bold ${editing?.id === event.id ? (portal === 'admin' ? 'bg-violetSpot text-white' : 'bg-emerald-700 text-white') : (portal === 'admin' ? 'text-violetSpot' : 'text-emerald-700')}`}>Edit</button>
                    <button aria-label={`Remove ${event.title}`} disabled={event.status === 'cancelled' || removingId === event.id} onClick={() => removeEvent(event)} className="rounded-xl px-3 py-2 font-bold text-red-600 disabled:opacity-30"><Trash2 size={17} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        <aside className="premium-card p-5">
          <h2 className="text-xl font-black">{portal === 'admin' ? 'Platform view' : 'Host tools'}</h2>
          <div className="mt-5 flex h-52 items-end gap-3">
            {events.slice(0, 8).map((event) => <div key={event.id} className="flex flex-1 flex-col items-center gap-2"><div className={`w-full rounded-t ${portal === 'admin' ? 'bg-violetSpot' : 'bg-emerald-700'}`} style={{ height: `${50 + event.ticket_types.reduce((s, t) => s + t.seats_booked, 0) / 3}px` }} /><span className="text-xs font-bold uppercase">{String(event.category).slice(0, 3)}</span></div>)}
          </div>
          <div className="mt-6 rounded-2xl bg-stone-50 p-4 dark:bg-white/10">
            <p className="font-bold">{portal === 'admin' ? 'Admin scoped controls' : 'Create, edit, check in'}</p>
            <p className="mt-1 text-sm text-stone-500">{portal === 'admin' ? 'Uses admin portal JWT and admin-only APIs.' : 'Uses host portal JWT and host-only APIs.'}</p>
          </div>
        </aside>
      </div>

      {editing && <section ref={editorRef} className="premium-card mt-8 scroll-mt-24 p-6 ring-4 ring-violetSpot/10">
        <div className="mb-6 flex items-center justify-between gap-4"><div><p className="eyebrow">{portal} tools</p><h2 className="text-2xl font-black">Edit · {editing.title}</h2><p className="mt-1 text-sm text-stone-500">Use the tabs below to update this specific event.</p></div><button onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2 font-bold">Close</button></div>
        <div className="mb-6 flex flex-wrap gap-2 border-b border-black/10 pb-3 dark:border-white/10">
          <button onClick={() => setEditTab('basic')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'basic' ? (portal === 'admin' ? 'bg-violetSpot text-white' : 'bg-emerald-700 text-white') : 'bg-stone-100 dark:bg-white/10'}`}>Basic details</button>
          <button onClick={() => setEditTab('type')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'type' ? (portal === 'admin' ? 'bg-violetSpot text-white' : 'bg-emerald-700 text-white') : 'bg-stone-100 dark:bg-white/10'}`}>Type details</button>
          <button onClick={() => setEditTab('seats')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'seats' ? (portal === 'admin' ? 'bg-violetSpot text-white' : 'bg-emerald-700 text-white') : 'bg-stone-100 dark:bg-white/10'}`}>Seat layout</button>
          {portal === 'host' && <button onClick={() => setEditTab('tickets')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'tickets' ? 'bg-emerald-700 text-white' : 'bg-stone-100 dark:bg-white/10'}`}>Tickets</button>}
          {portal === 'host' && <button onClick={() => setEditTab('activity')} className={`rounded-xl px-4 py-2 font-black ${editTab === 'activity' ? 'bg-emerald-700 text-white' : 'bg-stone-100 dark:bg-white/10'}`}>Activity</button>}
        </div>
        {editTab === 'basic' && <BasicDetailsForm portal={portal} event={editing} onSaved={(saved) => { setEditing(saved); setEvents((rows) => rows.map((row) => row.id === saved.id ? saved : row)) }} />}
        {editTab === 'type' && <TypeDetailsForm portal={portal} event={editing} onSaved={(saved) => { setEditing(saved); setEvents((rows) => rows.map((row) => row.id === saved.id ? saved : row)) }} />}
        {editTab === 'seats' && <SeatMapBuilder portal={portal} event={editing} onSaved={(saved) => { setEditing(saved); setEvents((rows) => rows.map((row) => row.id === saved.id ? saved : row)) }} />}
        {portal === 'host' && editTab === 'tickets' && <TicketManager event={editing} onSaved={(saved) => { setEditing(saved); setEvents((rows) => rows.map((row) => row.id === saved.id ? saved : row)) }} />}
        {portal === 'host' && editTab === 'activity' && <ActivityPanel event={editing} />}
      </section>}
    </main>
  )
}
