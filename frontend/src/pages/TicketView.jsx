import { QRCodeCanvas } from 'qrcode.react'
import { Barcode, Download, RefreshCw, ShieldCheck, TicketCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { formatDate } from '../components/EventCard'
import { getTicket, myBookings, rotatingQrToken } from '../lib/api'

export default function TicketView() {
  const { id } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [booking, setBooking] = useState(state?.booking || null)
  const [loading, setLoading] = useState(!state?.booking)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (booking) return
    getTicket(id)
      .catch(() => myBookings().then((rows) => rows.find((item) => item.id === id) || null))
      .then(setBooking)
      .finally(() => setLoading(false))
  }, [booking, id])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (loading) return <main className="mx-auto max-w-3xl p-8"><div className="h-80 rounded-3xl skeleton" /></main>
  if (!booking) return <main className="p-8"><p className="mb-4 font-bold">Ticket not found.</p><button onClick={() => navigate('/profile')} className="rounded-xl bg-brand-500 px-5 py-3 font-bold text-white">Back to bookings</button></main>

  const token = rotatingQrToken(booking)
  const refreshIn = 30 - (Math.floor(now / 1000) % 30)
  const showtime = booking.seat_preferences?.showtime

  return (
    <main className="premium-page min-h-screen px-4 py-10 pb-24">
      <section className="mx-auto max-w-3xl">
        <div className="premium-card overflow-hidden p-0">
          <div className="relative h-56 overflow-hidden">
            <img src={booking.event.banner_image_url} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 to-transparent" />
            <div className="absolute bottom-5 left-5 text-white">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase backdrop-blur"><TicketCheck size={14} />E-ticket</p>
              <h1 className="mt-3 line-clamp-2 text-3xl font-extrabold">{booking.event.title}</h1>
            </div>
          </div>
          <div className="grid gap-6 p-6 md:grid-cols-[1fr_220px]">
            <div>
              <p className="text-stone-600 dark:text-stone-300">{formatDate(booking.event.start_at)}</p>
              <p className="mt-1 text-stone-600 dark:text-stone-300">{booking.event.venue.name}, {booking.event.venue.city}</p>
              <p className="mt-6 font-bold">Order ID: {booking.id}</p>
              <p>{booking.ticket_type.name} · {booking.quantity} ticket(s)</p>
              {showtime && <p className="mt-2 font-bold">Showtime: {new Date(showtime.starts_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
              {booking.seat_preferences?.seats?.length > 0 && <p className="mt-2 font-bold">Seats: {booking.seat_preferences.seats.join(', ')}</p>}
              {booking.reserved_table_id && <p className="mt-2 font-bold">Table reservation: {booking.reserved_table_id}</p>}
              {booking.payment && <p className="mt-2 text-sm font-semibold text-stone-500">Paid via {booking.payment.method?.toUpperCase()} · Total ₹{Number(booking.total_price || 0).toLocaleString('en-IN')}</p>}
              {booking.insurance && <p className="mt-2 text-sm font-bold text-emerald-700"><ShieldCheck className="mr-1 inline" size={15} />{booking.insurance.name} active</p>}
            </div>
            <div className="rounded-3xl bg-white p-4 text-center text-ink shadow-card">
              <QRCodeCanvas value={token} size={180} includeMargin />
              <p className="mt-2 flex items-center justify-center gap-1 text-xs font-bold"><RefreshCw size={13} />Refreshes in {refreshIn}s</p>
            </div>
          </div>
          <div className="mx-6 mb-6 rounded-2xl border border-black/10 bg-white p-4 text-ink dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[.2em] text-stone-500"><Barcode size={16} />Barcode</div>
            <div className="mt-3 flex h-16 items-end gap-1 overflow-hidden">
              {token.slice(0, 48).split('').map((char, index) => <span key={`${char}-${index}`} className="w-1 bg-ink" style={{ height: `${24 + (char.charCodeAt(0) % 36)}px` }} />)}
            </div>
            <p className="mt-2 font-mono text-xs">{booking.id}</p>
          </div>
          <div className="border-t border-black/10 p-4 dark:border-white/10"><a href={booking.pdf_url || '#'} className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 font-bold text-white shadow-glow-brand"><Download size={18} /> Download PDF</a></div>
        </div>
      </section>
    </main>
  )
}
