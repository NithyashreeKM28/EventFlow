import confetti from 'canvas-confetti'
import { BadgePercent, Building2, CheckCircle2, Clock3, CreditCard, Gift, Landmark, LoaderCircle, ShieldCheck, Smartphone, UsersRound, UserRound, WalletCards } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import SeatMapPicker from '../components/new/SeatMapPicker'
import { addLoyaltyPoints, applyCouponCode, applyGiftCardCode, bookTicket, couponCatalog, dynamicPrice, getEvent, getEventShowtimes, getQueue, getSeatMap, giftCards, holdSeats, insurancePlans, insuranceQuote, joinVirtualQueue, passQueue, paymentMethods, refundPolicyForEvent, releaseSeats, saveLocalBooking } from '../lib/api'

const methodIcons = { upi: Smartphone, card: CreditCard, wallet: WalletCards, netbanking: Landmark }

export default function Booking() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [step, setStep] = useState(1)
  const [ticketId, setTicketId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [form, setForm] = useState({ attendee_name: '', attendee_email: '', attendee_phone: '', college_id: '' })
  const [seatMap, setSeatMap] = useState(null)
  const [selectedSeats, setSelectedSeats] = useState([])
  const [selectedTable, setSelectedTable] = useState('')
  const [holdToken, setHoldToken] = useState('')
  const [holdSeconds, setHoldSeconds] = useState(0)
  const [holding, setHolding] = useState(false)
  const [showtimeId, setShowtimeId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('upi')
  const [couponCode, setCouponCode] = useState('')
  const [giftCode, setGiftCode] = useState('')
  const [appliedOffer, setAppliedOffer] = useState(null)
  const [appliedGift, setAppliedGift] = useState(null)
  const [splitEnabled, setSplitEnabled] = useState(false)
  const [queue, setQueue] = useState(null)
  const [insurancePlan, setInsurancePlan] = useState('none')

  useEffect(() => {
    getEvent(slug).then(async (data) => {
      setEvent(data)
      setTicketId(data.ticket_types[0]?.id)
      setSeatMap(await getSeatMap(data))
      setShowtimeId(getEventShowtimes(data)[0]?.id || '')
      const existingQueue = getQueue(data.id)
      setQueue(existingQueue || joinVirtualQueue(data))
    })
  }, [slug])

  useEffect(() => {
    if (!queue || queue.passed || queue.wait_seconds <= 0 || !event) return undefined
    const timer = setInterval(() => {
      setQueue((current) => {
        if (!current || current.passed) return current
        if (current.wait_seconds <= 1) return passQueue(event.id)
        return { ...current, wait_seconds: current.wait_seconds - 1, position: Math.max(1, current.position - (current.wait_seconds % 10 === 0 ? 1 : 0)) }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [queue, event])

  useEffect(() => {
    if (!holdSeconds) return undefined
    const timer = setInterval(() => setHoldSeconds((value) => {
      if (value <= 1) {
        if (holdToken && event) releaseSeats(event.id, holdToken).catch(() => {})
        setHoldToken('')
        setStep(1)
        setSelectedSeats([])
        setSelectedTable('')
        toast.error('Your hold expired, please reselect')
        return 0
      }
      return value - 1
    }), 1000)
    return () => clearInterval(timer)
  }, [holdSeconds, holdToken, event])

  useEffect(() => {
    if (step === 4) confetti({ particleCount: 120, spread: 80, origin: { y: 0.4 } })
  }, [step])

  const ticket = useMemo(() => event?.ticket_types.find((item) => item.id === ticketId), [event, ticketId])
  const showtimes = useMemo(() => event ? getEventShowtimes(event) : [], [event])
  const selectedShowtime = showtimes.find((item) => item.id === showtimeId) || showtimes[0]
  const selectedMethod = paymentMethods.find((item) => item.id === paymentMethod) || paymentMethods[0]
  const selectedSeatObjects = useMemo(() => (seatMap?.seats || []).filter((seat) => selectedSeats.includes(seat.id)), [seatMap, selectedSeats])
  const pricedTicket = event && ticket ? dynamicPrice(ticket.price, event) : { price: Number(ticket?.price || 0), surgeAmount: 0, level: 'normal', surgePercent: 0 }
  const seatPremium = selectedSeatObjects.reduce((sum, seat) => sum + Number(seat.price_premium || tierPremium(seat.category)), 0)
  const subtotal = Number(pricedTicket.price || 0) * quantity + seatPremium
  const offer = appliedOffer ? applyCouponCode(appliedOffer.code, subtotal, paymentMethod) : { discount: 0, cashback: 0 }
  const gift = appliedGift ? applyGiftCardCode(appliedGift.code, subtotal - offer.discount) : { discount: 0 }
  const insurance = insuranceQuote(insurancePlan, subtotal)
  const gatewayFee = subtotal > 0 ? Math.round((subtotal - offer.discount - gift.discount) * selectedMethod.fee) : 0
  const total = Math.max(0, subtotal - offer.discount - gift.discount + gatewayFee + insurance.fee)
  const refundPolicy = event ? refundPolicyForEvent(event) : null
  const queueBlocked = queue && !queue.passed && queue.wait_seconds > 0

  async function confirm() {
    try {
      const booking = await bookTicket({
        ticket_type_id: ticketId,
        quantity,
        ...form,
        gateway: total === 0 ? 'free' : selectedMethod.gateway,
        hold_token: holdToken || undefined,
        reserved_table_id: selectedTable || undefined,
        seat_ids: selectedSeats.length ? selectedSeats : undefined,
        seat_preferences: { seats: selectedSeatObjects.map((seat) => seat.label), showtime: selectedShowtime },
        total_price: total,
        payment: { method: paymentMethod, gateway: selectedMethod.gateway, fee: gatewayFee, split: splitEnabled ? splitPlan(total, quantity) : [], status: 'success' },
        coupon: appliedOffer ? { code: appliedOffer.code, discount: offer.discount, cashback: offer.cashback } : null,
        gift_card: appliedGift ? { code: appliedGift.code, discount: gift.discount } : null,
        dynamic_pricing: { demand: pricedTicket.level, surge_amount: pricedTicket.surgeAmount, surge_percent: pricedTicket.surgePercent },
        insurance: insurance.plan.id !== 'none' ? { ...insurance.plan, fee: insurance.fee } : null,
      })
      saveLocalBooking(booking)
      addLoyaltyPoints(total)
      toast.success('Booking confirmed. Rewards points added.')
      navigate(`/booking/${booking.id}/ticket`, { state: { booking } })
    } catch (error) {
      toast.error(error.message || 'Could not confirm booking')
    }
  }

  async function continueBooking() {
    if (queueBlocked) return toast.error('Please wait for the virtual queue to finish')
    if (step !== 1 || event.seating_mode === 'none') return setStep((value) => value + 1)
    if (event.seating_mode === 'reserved_seats' && selectedSeats.length !== quantity) return toast.error(`Select exactly ${quantity} seat${quantity > 1 ? 's' : ''}`)
    if (event.seating_mode === 'table_reservation' && !selectedTable) return toast.error('Select a table to continue')
    setHolding(true)
    try {
      const hold = await holdSeats(event.id, event.seating_mode === 'reserved_seats' ? { seat_ids: selectedSeats } : { table_id: selectedTable })
      setHoldToken(hold.hold_token)
      setHoldSeconds(hold.hold_seconds || 600)
      setStep(2)
    } catch (error) {
      toast.error(error.message || 'This seat was just taken')
      setSelectedSeats([])
      setSelectedTable('')
      setSeatMap(await getSeatMap(event))
    } finally {
      setHolding(false)
    }
  }

  async function goBack() {
    if (step === 2 && holdToken) {
      await releaseSeats(event.id, holdToken).catch(() => {})
      setHoldToken('')
      setHoldSeconds(0)
      setSelectedSeats([])
      setSelectedTable('')
    }
    setStep((value) => value - 1)
  }

  function nextStep() {
    if (step === 2) {
      if (!form.attendee_name.trim()) return toast.error('Enter attendee name')
      if (!form.attendee_email.trim()) return toast.error('Enter attendee email')
      if (!form.attendee_phone.trim()) return toast.error('Enter attendee phone')
      if (event.access_policy?.require_college_id && !form.college_id.trim()) return toast.error('Enter college ID')
    }
    continueBooking()
  }

  function applyOffer(code = couponCode) {
    const result = applyCouponCode(code, subtotal, paymentMethod)
    if (!result.valid) return toast.error(result.message)
    setAppliedOffer(result.coupon)
    setCouponCode(result.coupon.code)
    toast.success(result.message)
  }

  function applyGift(code = giftCode) {
    const result = applyGiftCardCode(code, subtotal - offer.discount)
    if (!result.valid) return toast.error(result.message)
    setAppliedGift(result.card)
    setGiftCode(result.card.code)
    toast.success(result.message)
  }

  if (!event) return <main className="mx-auto max-w-5xl p-4"><div className="h-96 rounded-2xl skeleton" /></main>

  return <main className="mx-auto max-w-5xl px-4 py-10 pb-24">
    <h1 className="font-display text-4xl font-extrabold text-brand-900 dark:text-white">Book tickets</h1>
    <p className="mt-2 text-stone-600 dark:text-stone-300">{event.title}</p>
    {queue && <QueueBanner queue={queue} demand={pricedTicket} />}
    {holdSeconds > 0 && <div className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black ${holdSeconds < 120 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}><Clock3 size={16} /> Your seats are held for {Math.floor(holdSeconds / 60)}:{String(holdSeconds % 60).padStart(2, '0')}</div>}
    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
      <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-card dark:border-brand-700/30 dark:bg-brand-900/20">
        <div className="mb-6 grid gap-2 text-center text-xs font-black md:grid-cols-4">
          {['Select tickets', 'Attendee details', 'Payment', 'Confirmation'].map((label, index) => <span key={label} className={`rounded-full px-3 py-2 ${step > index + 1 ? 'bg-emerald-600 text-white' : step === index + 1 ? 'bg-brand-500 text-white shadow-glow-brand' : 'bg-stone-100 text-stone-500 dark:bg-white/10'}`}>{label}</span>)}
        </div>
        {step === 1 && <div className="space-y-4">
          <ShowtimeCalendar showtimes={showtimes} selected={showtimeId} onChange={setShowtimeId} />
          {event.ticket_types.map((item) => {
            const price = dynamicPrice(item.price, event)
            return <button key={item.id} onClick={() => setTicketId(item.id)} className={`w-full rounded-2xl border p-4 text-left transition ${ticketId === item.id ? 'border-brand-500 ring-4 ring-brand-500/15' : 'border-black/10 hover:border-brand-300 dark:border-white/10'}`}><div className="flex justify-between gap-4 font-extrabold"><span>{item.name}</span><span>{Number(price.price) === 0 ? 'Free' : `₹${price.price.toLocaleString('en-IN')}`}</span></div><p className="mt-1 text-sm text-stone-500">{item.total_seats - item.seats_booked} seats left · max {item.max_per_user}</p>{price.surgeAmount > 0 && <p className="mt-2 text-xs font-black text-amber-700">Dynamic pricing: +₹{price.surgeAmount} due to {price.level} demand</p>}</button>
          })}
          <label className="block font-bold">Group size</label>
          <input type="number" min="1" max={ticket?.max_per_user || 6} value={quantity} onChange={(event) => {
            const next = Math.max(1, Math.min(ticket?.max_per_user || 6, Number(event.target.value) || 1))
            setQuantity(next)
            setSelectedSeats((current) => current.slice(0, next))
          }} className="h-11 w-28 rounded-xl border px-3 dark:bg-[#211f2a]" />
          <p className="rounded-xl bg-stone-100 p-3 text-sm font-bold text-stone-600 dark:bg-white/10 dark:text-stone-300"><UsersRound className="mr-2 inline" size={16} />Group booking keeps selected seats together when possible.</p>
          <SeatMapPicker seatMap={seatMap} quantity={quantity} selectedSeats={selectedSeats} selectedTable={selectedTable} onSeatsChange={setSelectedSeats} onTableChange={setSelectedTable} />
        </div>}
        {step === 2 && <div className="grid gap-4"><Field label="Name" value={form.attendee_name} onChange={(value) => setForm({ ...form, attendee_name: value })} /><Field label="Email" value={form.attendee_email} onChange={(value) => setForm({ ...form, attendee_email: value })} /><Field label="Phone" value={form.attendee_phone} onChange={(value) => setForm({ ...form, attendee_phone: value })} />{event.access_policy?.require_college_id && <Field label="College ID" value={form.college_id} onChange={(value) => setForm({ ...form, college_id: value })} />}</div>}
        {step === 3 && <PaymentStep paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} couponCode={couponCode} setCouponCode={setCouponCode} applyOffer={applyOffer} giftCode={giftCode} setGiftCode={setGiftCode} applyGift={applyGift} splitEnabled={splitEnabled} setSplitEnabled={setSplitEnabled} total={total} quantity={quantity} insurancePlan={insurancePlan} setInsurancePlan={setInsurancePlan} subtotal={subtotal} />}
        {step === 4 && <div className="rounded-2xl bg-emerald-50 p-5 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"><CheckCircle2 /><h2 className="mt-3 text-xl font-extrabold">Ready to confirm</h2><p className="mt-2">Your order ID, QR code, barcode, loyalty points, and e-ticket will be generated after confirmation.</p></div>}
        <div className="mt-8 flex justify-between">
          <button disabled={step === 1} onClick={goBack} className="rounded-xl border border-black/10 px-5 py-3 font-bold disabled:opacity-40 dark:border-white/10">Back</button>
          {step < 4 ? <button disabled={holding || queueBlocked} onClick={nextStep} className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 font-bold text-white disabled:opacity-60">{holding && <LoaderCircle className="animate-spin" size={18} />}Continue</button> : <button onClick={confirm} className="rounded-xl bg-accent-500 px-5 py-3 font-bold text-white">Confirm Booking</button>}
        </div>
      </section>
      <aside className="h-max rounded-2xl border border-black/10 bg-white p-5 shadow-card dark:border-brand-700/30 dark:bg-brand-900/20">
        <UserRound className="text-brand-500" />
        <h2 className="mt-3 text-xl font-extrabold">Order summary</h2>
        <p className="mt-4 font-semibold">{ticket?.name} x {quantity}</p>
        {selectedShowtime && <p className="mt-2 flex items-start gap-2 text-sm font-bold text-stone-500"><Building2 size={16} />{selectedShowtime.venue_name}, {new Date(selectedShowtime.starts_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
        {selectedSeats.length > 0 && <p className="mt-2 text-sm font-bold text-brand-500">Seats: {selectedSeatObjects.map((seat) => seat.label).join(', ')}</p>}
        {selectedTable && <p className="mt-2 text-sm font-bold text-brand-500">Table: {seatMap.tables.find((table) => table.id === selectedTable)?.label || selectedTable}</p>}
        <div className="mt-5 space-y-2 border-t border-black/10 pt-4 text-sm font-semibold dark:border-white/10">
          <SummaryRow label="Dynamic ticket subtotal" value={subtotal} />
          {pricedTicket.surgeAmount > 0 && <SummaryRow label="Surge included" value={pricedTicket.surgeAmount * quantity} />}
          {offer.discount > 0 && <SummaryRow label={`Offer ${appliedOffer?.code}`} value={-offer.discount} />}
          {gift.discount > 0 && <SummaryRow label={`Voucher ${appliedGift?.code}`} value={-gift.discount} />}
          {insurance.fee > 0 && <SummaryRow label={insurance.plan.name} value={insurance.fee} />}
          {offer.cashback > 0 && <p className="flex justify-between text-emerald-600"><span>Cashback</span><span>₹{offer.cashback.toLocaleString('en-IN')}</span></p>}
          {gatewayFee > 0 && <SummaryRow label="Gateway fee" value={gatewayFee} />}
        </div>
        <p className="mt-2 text-3xl font-extrabold">{total === 0 ? 'Free' : `₹${total.toLocaleString('en-IN')}`}</p>
        {splitEnabled && <div className="mt-3 rounded-xl bg-violetSpot/10 p-3 text-xs font-bold text-violetSpot">{splitPlan(total, quantity).map((part) => `${part.name}: ₹${part.amount}`).join(' · ')}</div>}
        {refundPolicy && <p className="mt-3 rounded-xl bg-stone-100 p-3 text-xs font-bold text-stone-600 dark:bg-white/10 dark:text-stone-300">{refundPolicy.label}</p>}
      </aside>
    </div>
  </main>
}

function QueueBanner({ queue, demand }) {
  return <div className={`mt-4 rounded-2xl border p-4 ${queue.passed ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="flex items-center gap-2 font-black"><ShieldCheck size={18} />Virtual waiting room</p>
      <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-black">Bot check: {queue.bot_check}</span>
    </div>
    <p className="mt-2 text-sm font-bold">{queue.passed ? 'Queue cleared. You can continue booking.' : `Position ${queue.position}, estimated wait ${queue.wait_seconds}s. Demand is ${demand.level}.`}</p>
  </div>
}

function PaymentStep({ paymentMethod, setPaymentMethod, couponCode, setCouponCode, applyOffer, giftCode, setGiftCode, applyGift, splitEnabled, setSplitEnabled, total, quantity, insurancePlan, setInsurancePlan, subtotal }) {
  return <div className="space-y-5">
    <div className="rounded-2xl bg-surface-muted p-5 dark:bg-brand-900/30">
      <CreditCard className="text-brand-500" />
      <h2 className="mt-3 text-xl font-extrabold">Choose payment method</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {paymentMethods.map((method) => {
          const Icon = methodIcons[method.id] || CreditCard
          return <button key={method.id} onClick={() => setPaymentMethod(method.id)} className={`rounded-2xl border p-4 text-left transition ${paymentMethod === method.id ? 'border-brand-500 bg-white ring-4 ring-brand-500/15 dark:bg-brand-900/40' : 'border-black/10 bg-white/70 dark:border-white/10 dark:bg-white/10'}`}>
            <Icon className="text-brand-500" size={20} />
            <p className="mt-2 font-black">{method.label}</p>
            <p className="text-sm text-stone-500">{method.hint}</p>
          </button>
        })}
      </div>
    </div>
    <div className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
      <h2 className="flex items-center gap-2 font-black"><BadgePercent size={18} /> Coupons and offers</h2>
      <div className="mt-3 flex gap-2">
        <input value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} placeholder="Promo code" className="premium-input min-w-0 flex-1" />
        <button onClick={() => applyOffer()} className="rounded-xl bg-brand-500 px-4 font-black text-white">Apply</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{couponCatalog.map((coupon) => <button key={coupon.code} onClick={() => applyOffer(coupon.code)} className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-black dark:bg-white/10">{coupon.code} · {coupon.label}</button>)}</div>
    </div>
    <div className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
      <h2 className="flex items-center gap-2 font-black"><Gift size={18} /> Gift cards and split pay</h2>
      <div className="mt-3 flex gap-2">
        <input value={giftCode} onChange={(event) => setGiftCode(event.target.value.toUpperCase())} placeholder="Gift card or voucher" className="premium-input min-w-0 flex-1" />
        <button onClick={() => applyGift()} className="rounded-xl bg-emerald-700 px-4 font-black text-white">Redeem</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{giftCards.map((card) => <button key={card.code} onClick={() => applyGift(card.code)} className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-black dark:bg-white/10">{card.code} · ₹{card.balance}</button>)}</div>
      <label className="mt-4 flex items-center gap-3 rounded-xl bg-stone-100 p-3 text-sm font-black dark:bg-white/10"><input type="checkbox" checked={splitEnabled} onChange={(event) => setSplitEnabled(event.target.checked)} className="h-5 w-5 accent-[#534AB7]" />Split payment across {quantity} attendee{quantity > 1 ? 's' : ''}</label>
      {splitEnabled && <p className="mt-2 text-sm font-bold text-stone-500">{splitPlan(total, quantity).map((part) => `${part.name}: ₹${part.amount}`).join(' · ')}</p>}
    </div>
    <div className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
      <h2 className="flex items-center gap-2 font-black"><ShieldCheck size={18} /> Cancellation protection</h2>
      <div className="mt-3 grid gap-2">
        {insurancePlans.map((plan) => {
          const quote = insuranceQuote(plan.id, subtotal)
          return <button key={plan.id} onClick={() => setInsurancePlan(plan.id)} className={`rounded-xl border p-3 text-left ${insurancePlan === plan.id ? 'border-brand-500 bg-brand-500 text-white' : 'border-black/10 bg-stone-50 dark:border-white/10 dark:bg-white/10'}`}>
            <span className="font-black">{plan.name} {quote.fee > 0 && `· ₹${quote.fee}`}</span>
            <span className="mt-1 block text-xs opacity-80">{plan.label}</span>
          </button>
        })}
      </div>
    </div>
  </div>
}

function ShowtimeCalendar({ showtimes, selected, onChange }) {
  const groups = showtimes.reduce((acc, item) => {
    const key = new Date(item.starts_at).toDateString()
    return { ...acc, [key]: [...(acc[key] || []), item] }
  }, {})
  return <section className="rounded-2xl border border-black/10 p-4 dark:border-white/10">
    <h2 className="font-black">Showtime calendar</h2>
    <div className="mt-3 grid gap-3">
      {Object.entries(groups).map(([day, rows]) => <div key={day}>
        <p className="mb-2 text-sm font-black text-stone-500">{new Date(day).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
        <div className="flex flex-wrap gap-2">{rows.map((show) => <button key={show.id} onClick={() => onChange(show.id)} className={`rounded-xl border px-3 py-2 text-left text-sm font-bold ${selected === show.id ? 'border-brand-500 bg-brand-500 text-white' : 'border-black/10 bg-white dark:border-white/10 dark:bg-white/10'}`}>
          {new Date(show.starts_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}<span className="block text-xs opacity-75">{show.screen} · {show.language}</span>
        </button>)}</div>
      </div>)}
    </div>
  </section>
}

function SummaryRow({ label, value }) {
  const amount = Math.abs(value).toLocaleString('en-IN')
  return <p className="flex justify-between"><span>{label}</span><span>{value < 0 ? '-' : ''}₹{amount}</span></p>
}

function splitPlan(total, quantity) {
  const count = Math.max(1, Number(quantity || 1))
  const base = Math.floor(total / count)
  return Array.from({ length: count }, (_, index) => ({ name: `P${index + 1}`, amount: index === count - 1 ? total - base * (count - 1) : base }))
}

function tierPremium(category) {
  return { vip: 400, premium: 200, standard: 0 }[category] || 0
}

function Field({ label, value, onChange }) {
  return <label className="block font-bold">{label}<input value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-black/10 px-3 font-medium dark:border-white/10 dark:bg-[#211f2a]" /></label>
}
