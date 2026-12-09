import { demoEvents } from './sampleData'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'
const BACKEND_BASE = API_BASE === '/api' ? '/api' : API_BASE.replace(/\/api\/?$/, '')

async function request(path, options = {}) {
  const token = localStorage.getItem('eventspot_token')
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || 'Request failed')
  return res.json()
}

export async function getEvents(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString()
  try {
    const rows = (await request(`/events${query ? `?${query}` : ''}`)).map(normalizeEvent)
    return rows.length ? rows : filterEvents(demoEvents.map(normalizeEvent), params)
  } catch {
    return filterEvents(demoEvents.map(normalizeEvent), params)
  }
}

export const paymentMethods = [
  { id: 'upi', label: 'UPI', gateway: 'razorpay', fee: 0, hint: 'PhonePe, GPay, Paytm, BHIM' },
  { id: 'card', label: 'Cards', gateway: 'stripe', fee: 0.018, hint: 'Credit and debit cards' },
  { id: 'wallet', label: 'Wallets', gateway: 'razorpay', fee: 0.01, hint: 'Paytm, Amazon Pay, Mobikwik' },
  { id: 'netbanking', label: 'Net banking', gateway: 'razorpay', fee: 0.012, hint: 'All major Indian banks' },
]

export const couponCatalog = [
  { code: 'EVENT10', label: '10% off', type: 'percent', value: 10, maxDiscount: 300, minAmount: 300 },
  { code: 'BANK150', label: 'Bank offer', type: 'flat', value: 150, minAmount: 999, method: 'card' },
  { code: 'UPICASH', label: 'UPI cashback', type: 'cashback', value: 75, minAmount: 499, method: 'upi' },
  { code: 'FEST20', label: 'Festival pass offer', type: 'percent', value: 20, maxDiscount: 500, minAmount: 1500 },
]

export const giftCards = [
  { code: 'GIFT500', balance: 500, label: 'EventSpot Gift Card ₹500' },
  { code: 'MOVIE250', balance: 250, label: 'Movie Night Voucher ₹250' },
  { code: 'STREAM199', balance: 199, label: 'Stream rental voucher' },
]

export const membershipTiers = [
  { name: 'Bronze', min: 0, multiplier: 1, perks: ['Basic rewards', 'Event reminders'] },
  { name: 'Silver', min: 1000, multiplier: 1.25, perks: ['Priority queue', 'Extra cashback offers'] },
  { name: 'Gold', min: 3000, multiplier: 1.5, perks: ['Early access', 'Lower convenience fees'] },
  { name: 'Platinum', min: 7500, multiplier: 2, perks: ['VIP queue', 'Partner lounge offers'] },
]

export function demandForEvent(event) {
  const total = event.ticket_types.reduce((sum, ticket) => sum + Number(ticket.total_seats || 0), 0)
  const booked = event.ticket_types.reduce((sum, ticket) => sum + Number(ticket.seats_booked || 0), 0)
  const ratio = total ? booked / total : 0
  const hoursToStart = (new Date(event.start_at).getTime() - Date.now()) / 3600000
  const lastMinute = hoursToStart > 0 && hoursToStart < 48 ? 0.08 : 0
  const surge = ratio > 0.85 ? 0.22 : ratio > 0.7 ? 0.14 : ratio > 0.5 ? 0.08 : 0
  return {
    booked,
    total,
    ratio,
    level: ratio > 0.85 ? 'very high' : ratio > 0.7 ? 'high' : ratio > 0.5 ? 'rising' : 'normal',
    surgePercent: Math.min(0.3, surge + lastMinute),
    queueWaitSeconds: ratio > 0.85 ? 75 : ratio > 0.7 ? 35 : 0,
    botRisk: ratio > 0.85 ? 'strict' : ratio > 0.7 ? 'medium' : 'standard',
  }
}

export function dynamicPrice(basePrice, event) {
  const demand = demandForEvent(event)
  const price = Math.round(Number(basePrice || 0) * (1 + demand.surgePercent))
  return { price, surgeAmount: Math.max(0, price - Number(basePrice || 0)), ...demand }
}

export function joinVirtualQueue(event) {
  const demand = demandForEvent(event)
  const existing = readStoredJson('eventspot_queue', {})
  const queue = {
    id: `Q-${Date.now().toString().slice(-6)}`,
    event_id: event.id,
    position: Math.max(1, Math.round(demand.queueWaitSeconds / 5) + 1),
    wait_seconds: demand.queueWaitSeconds,
    bot_check: demand.botRisk,
    joined_at: new Date().toISOString(),
    passed: demand.queueWaitSeconds === 0,
  }
  localStorage.setItem('eventspot_queue', JSON.stringify({ ...existing, [event.id]: queue }))
  return queue
}

export function passQueue(eventId) {
  const queues = readStoredJson('eventspot_queue', {})
  queues[eventId] = { ...(queues[eventId] || {}), passed: true, wait_seconds: 0 }
  localStorage.setItem('eventspot_queue', JSON.stringify(queues))
  return queues[eventId]
}

export function getQueue(eventId) {
  return readStoredJson('eventspot_queue', {})[eventId] || null
}

export function applyGiftCardCode(code, amount) {
  const card = giftCards.find((item) => item.code === String(code || '').trim().toUpperCase())
  if (!card) return { valid: false, discount: 0, message: 'Gift card or voucher not found' }
  return { valid: true, card, discount: Math.min(Number(amount || 0), card.balance), message: `${card.label} applied` }
}

export function getLoyalty() {
  const stored = readStoredJson('eventspot_loyalty', null)
  const bookings = readStoredJson('eventspot_bookings', [])
  const spend = Array.isArray(bookings) ? bookings.filter((booking) => booking.status !== 'cancelled').reduce((sum, booking) => sum + Number(booking.total_price || 0), 0) : 0
  const points = stored?.points ?? Math.floor(spend / 10)
  const tier = [...membershipTiers].reverse().find((item) => spend >= item.min) || membershipTiers[0]
  return { spend, points, tier }
}

export function addLoyaltyPoints(amount) {
  const current = getLoyalty()
  const next = { points: current.points + Math.floor(Number(amount || 0) / 10), updated_at: new Date().toISOString() }
  localStorage.setItem('eventspot_loyalty', JSON.stringify(next))
  return getLoyalty()
}

export async function getRecommendations() {
  const [events, bookings] = await Promise.all([getEvents({ sort: 'relevance' }), myBookings().catch(() => [])])
  const wishlist = getWishlist()
  const profile = getStoredProfile()
  const preferred = new Set([...(profile.preferences?.categories || []), ...bookings.map((booking) => booking.event?.category).filter(Boolean)])
  return events
    .map((event) => ({
      ...event,
      recommendation_score: (preferred.has(event.category) ? 45 : 0) + (wishlist.includes(event.id) ? 25 : 0) + (event.is_featured ? 15 : 0) + Math.max(0, 15 - Math.floor((new Date(event.start_at) - Date.now()) / 86400000)),
    }))
    .sort((a, b) => b.recommendation_score - a.recommendation_score)
    .slice(0, 6)
}

export function scheduleReminder(event, minutesBefore = 60) {
  const reminders = readStoredJson('eventspot_reminders', [])
  const reminder = {
    id: `REM-${Date.now().toString().slice(-6)}`,
    event_id: event.id,
    title: event.title,
    fire_at: new Date(new Date(event.start_at).getTime() - minutesBefore * 60000).toISOString(),
    minutes_before: minutesBefore,
    channel: 'push',
    status: Notification?.permission === 'granted' ? 'scheduled' : 'permission_needed',
  }
  localStorage.setItem('eventspot_reminders', JSON.stringify([reminder, ...(Array.isArray(reminders) ? reminders : [])]))
  return reminder
}

export function getReminders() {
  const rows = readStoredJson('eventspot_reminders', [])
  return Array.isArray(rows) ? rows : []
}

export async function shareEvent(event, booking = null) {
  const payload = {
    title: booking ? `I booked ${event.title}` : event.title,
    text: booking ? `My EventSpot ticket is ready for ${event.title}` : `Check out ${event.title} on EventSpot`,
    url: `${window.location.origin}/events/${event.slug}`,
  }
  if (navigator.share) {
    await navigator.share(payload)
    return { shared: true, method: 'native' }
  }
  await navigator.clipboard?.writeText(payload.url)
  return { shared: true, method: 'clipboard' }
}

export const streamCatalog = [
  { id: 'stream-1', title: 'Indie Film Premiere: After Hours', type: 'rent', price: 149, language: 'English', expires_in: '48 hours', image: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1000&q=80' },
  { id: 'stream-2', title: 'Kannada Comedy Special', type: 'buy', price: 299, language: 'Kannada', expires_in: 'Lifetime access', image: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1000&q=80' },
  { id: 'stream-3', title: 'Concert Replay: Neon Nights', type: 'rent', price: 199, language: 'Hindi, English', expires_in: '72 hours', image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80' },
]

export function purchaseStream(item, payment = 'upi') {
  const purchases = readStoredJson('eventspot_streams', [])
  const purchase = { id: `STR-${Date.now().toString().slice(-6)}`, item, payment, status: 'active', purchased_at: new Date().toISOString() }
  localStorage.setItem('eventspot_streams', JSON.stringify([purchase, ...(Array.isArray(purchases) ? purchases : [])]))
  return purchase
}

export function getStreamPurchases() {
  const rows = readStoredJson('eventspot_streams', [])
  return Array.isArray(rows) ? rows : []
}

export function partnerInventory(events) {
  return events.map((event) => {
    const demand = demandForEvent(event)
    return {
      event,
      demand,
      revenue: event.ticket_types.reduce((sum, ticket) => sum + Number(ticket.price || 0) * Number(ticket.seats_booked || 0), 0),
      inventory_left: event.ticket_types.reduce((sum, ticket) => sum + Number(ticket.total_seats || 0) - Number(ticket.seats_booked || 0), 0),
    }
  })
}

export const supportedCurrencies = [
  { code: 'INR', symbol: '₹', rate: 1, locale: 'en-IN' },
  { code: 'USD', symbol: '$', rate: 0.012, locale: 'en-US' },
  { code: 'EUR', symbol: '€', rate: 0.011, locale: 'de-DE' },
  { code: 'GBP', symbol: '£', rate: 0.0095, locale: 'en-GB' },
  { code: 'SGD', symbol: 'S$', rate: 0.016, locale: 'en-SG' },
]

export const supportedLanguages = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
]

export function formatMoney(amount, currencyCode = 'INR') {
  const currency = supportedCurrencies.find((item) => item.code === currencyCode) || supportedCurrencies[0]
  return new Intl.NumberFormat(currency.locale, { style: 'currency', currency: currency.code, maximumFractionDigits: currency.code === 'INR' ? 0 : 2 }).format(Number(amount || 0) * currency.rate)
}

export function rotatingQrToken(booking, windowMs = 30000) {
  const bucket = Math.floor(Date.now() / windowMs)
  return `${booking.qr_token || booking.id}|ROT:${bucket}|LOCK:${booking.id.slice(0, 8)}`
}

export function fraudScoreForEvent(event) {
  const demand = demandForEvent(event)
  const signals = [
    { label: 'Velocity', value: Math.min(100, Math.round(demand.ratio * 100 + demand.queueWaitSeconds / 2)) },
    { label: 'Bot fingerprint reuse', value: demand.botRisk === 'strict' ? 88 : demand.botRisk === 'medium' ? 54 : 18 },
    { label: 'Payment retries', value: demand.ratio > 0.85 ? 63 : 22 },
    { label: 'Seat hoarding', value: demand.ratio > 0.7 ? 71 : 26 },
  ]
  const score = Math.round(signals.reduce((sum, signal) => sum + signal.value, 0) / signals.length)
  return { score, risk: score > 70 ? 'high' : score > 40 ? 'medium' : 'low', signals }
}

export function analyticsSnapshot(events) {
  const inventory = partnerInventory(events)
  const revenue = inventory.reduce((sum, row) => sum + row.revenue, 0)
  const sold = events.reduce((sum, event) => sum + event.ticket_types.reduce((ticketSum, ticket) => ticketSum + Number(ticket.seats_booked || 0), 0), 0)
  const capacity = events.reduce((sum, event) => sum + event.ticket_types.reduce((ticketSum, ticket) => ticketSum + Number(ticket.total_seats || 0), 0), 0)
  return {
    revenue,
    sold,
    capacity,
    occupancy: capacity ? Math.round((sold / capacity) * 100) : 0,
    conversion: 7.8,
    refundRate: 2.1,
    series: inventory.slice(0, 8).map((row) => ({ label: row.event.title.split(' ').slice(0, 2).join(' '), revenue: row.revenue, occupancy: row.demand.ratio })),
  }
}

export const thirdPartyIntegrations = [
  { id: 'razorpay', name: 'Razorpay', type: 'Payment processor', status: 'connected' },
  { id: 'stripe', name: 'Stripe', type: 'International payments', status: 'sandbox' },
  { id: 'twilio', name: 'Twilio', type: 'SMS gateway', status: 'connected' },
  { id: 'sendgrid', name: 'SendGrid', type: 'Email gateway', status: 'connected' },
  { id: 'hubspot', name: 'HubSpot', type: 'CRM and marketing', status: 'ready' },
  { id: 'moengage', name: 'MoEngage', type: 'Marketing automation', status: 'ready' },
]

export function syncState() {
  return [
    { platform: 'Web', status: 'online', lastSync: 'now' },
    { platform: 'Android', status: 'online', lastSync: '8s ago' },
    { platform: 'iOS', status: 'online', lastSync: '12s ago' },
    { platform: 'Desktop', status: 'online', lastSync: '21s ago' },
  ]
}

export function bookingAssistantReply(message, events) {
  const text = String(message || '').toLowerCase()
  const city = ['bengaluru', 'mysuru', 'mumbai', 'delhi'].find((item) => text.includes(item))
  const category = ['music', 'movie', 'food', 'sports', 'comedy', 'art', 'tech'].find((item) => text.includes(item))
  const match = events.find((event) =>
    (!city || event.venue.city.toLowerCase() === city)
    && (!category || `${event.category} ${event.title}`.toLowerCase().includes(category === 'movie' ? 'screening' : category))
  ) || events[0]
  if (!match) return { text: 'Tell me a city, genre, or budget and I will suggest events.', event: null }
  return { text: `I recommend ${match.title} in ${match.venue.city}. It has ${match.seats_available} seats left and starts ${new Date(match.start_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.`, event: match }
}

export const insurancePlans = [
  { id: 'none', name: 'No protection', pricePercent: 0, refundPercent: 0, label: 'Standard event refund policy applies' },
  { id: 'flex', name: 'Flex Protect', pricePercent: 6, refundPercent: 90, label: 'Cancel up to 4 hours before showtime' },
  { id: 'premium', name: 'Premium Protect', pricePercent: 10, refundPercent: 100, label: 'Cancel anytime before entry scan' },
]

export function insuranceQuote(planId, subtotal) {
  const plan = insurancePlans.find((item) => item.id === planId) || insurancePlans[0]
  return { plan, fee: Math.round(Number(subtotal || 0) * plan.pricePercent / 100) }
}

export const architectureServices = [
  ['API Gateway', 'Routes traffic, auth, throttling'],
  ['Identity Service', 'Users, roles, sessions, device sync'],
  ['Catalog Service', 'Events, venues, showtimes, language metadata'],
  ['Inventory Service', 'Seats, holds, queue locks, race-condition prevention'],
  ['Pricing Service', 'Surge rules, coupons, gift cards, currency conversion'],
  ['Payment Service', 'UPI, cards, wallets, net banking, webhooks'],
  ['Ticket Service', 'Dynamic QR, barcode, check-in fraud controls'],
  ['Notification Service', 'Push, SMS, email, countdown reminders'],
  ['Streaming Service', 'TVOD rentals, live hybrid streams, DRM handoff'],
  ['Analytics Service', 'Sales, revenue, occupancy, organizer dashboards'],
]

export function infrastructureStatus() {
  return {
    cdnHitRate: 96,
    cacheTtl: '60s catalog / 5s inventory',
    loadBalancers: 3,
    apiReplicas: 12,
    workerReplicas: 8,
    queueDepth: 1840,
    autoscaling: 'CPU + queue depth + checkout latency',
    regions: ['Mumbai', 'Singapore', 'Frankfurt'],
  }
}

export function calculateCouponDiscount(coupon, subtotal, method = '') {
  if (!coupon || subtotal <= 0) return { discount: 0, cashback: 0, message: '' }
  if (coupon.minAmount && subtotal < coupon.minAmount) return { discount: 0, cashback: 0, message: `Minimum order is ₹${coupon.minAmount.toLocaleString('en-IN')}` }
  if (coupon.method && coupon.method !== method) return { discount: 0, cashback: 0, message: `Valid only for ${coupon.method}` }
  if (coupon.type === 'flat') return { discount: Math.min(subtotal, coupon.value), cashback: 0, message: `${coupon.label} applied` }
  if (coupon.type === 'cashback') return { discount: 0, cashback: coupon.value, message: `₹${coupon.value} cashback unlocked` }
  const discount = Math.min(Math.round(subtotal * coupon.value / 100), coupon.maxDiscount || subtotal)
  return { discount, cashback: 0, message: `${coupon.value}% off applied` }
}

export function applyCouponCode(code, subtotal, method = '') {
  const coupon = couponCatalog.find((item) => item.code === String(code || '').trim().toUpperCase())
  if (!coupon) return { valid: false, coupon: null, discount: 0, cashback: 0, message: 'Coupon code not found' }
  const result = calculateCouponDiscount(coupon, subtotal, method)
  return { valid: !result.message.startsWith('Minimum') && !result.message.startsWith('Valid only'), coupon, ...result }
}

function filterEvents(events, params = {}) {
  const now = Date.now()
  let rows = events.filter((event) =>
    event.status === 'published'
    && Number.isFinite(new Date(event.end_at || event.start_at).getTime())
    && new Date(event.end_at || event.start_at).getTime() >= now
  )
  if (params.city) rows = rows.filter((event) => event.venue?.city?.toLowerCase() === String(params.city).toLowerCase())
  if (params.category) rows = rows.filter((event) => event.category === params.category)
  if (params.venue_type) rows = rows.filter((event) => event.venue?.type === params.venue_type)
  if (params.q) {
    const q = String(params.q).toLowerCase()
    rows = rows.filter((event) => `${event.title} ${event.description} ${event.venue?.name} ${event.venue?.city}`.toLowerCase().includes(q))
  }
  if (params.date_from) {
    const from = new Date(`${params.date_from}T00:00:00`).getTime()
    rows = rows.filter((event) => new Date(event.start_at).getTime() >= from)
  }
  if (params.date_to) {
    const to = new Date(`${params.date_to}T23:59:59`).getTime()
    rows = rows.filter((event) => new Date(event.start_at).getTime() <= to)
  }
  if (params.min_price || params.max_price) {
    const low = Number(params.min_price || 0)
    const high = Number(params.max_price || Number.MAX_SAFE_INTEGER)
    rows = rows.filter((event) => event.ticket_types.some((ticket) => Number(ticket.price) >= low && Number(ticket.price) <= high))
  }
  if (params.featured !== undefined && params.featured !== '') rows = rows.filter((event) => Boolean(event.is_featured) === (params.featured === true || params.featured === 'true'))
  if (params.sort === 'price') rows.sort((a, b) => minTicketPrice(a) - minTicketPrice(b))
  else if (params.sort === 'relevance') rows.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || new Date(a.start_at) - new Date(b.start_at))
  else rows.sort((a, b) => new Date(a.start_at) - new Date(b.start_at))
  return rows
}

function minTicketPrice(event) {
  return Math.min(...event.ticket_types.map((ticket) => Number(ticket.price)), Number.MAX_SAFE_INTEGER)
}

export async function getEvent(slug) {
  try {
    return normalizeEvent(await request(`/events/${slug}`))
  } catch {
    return normalizeEvent(demoEvents.find((event) => event.slug === slug) || demoEvents[0])
  }
}

function normalizeEvent(event) {
  const seatsAvailable = event.seats_available ?? event.ticket_types.reduce((sum, ticket) => sum + ticket.total_seats - ticket.seats_booked, 0)
  const tablesAvailable = event.tables_available ?? event.available_tables ?? event.venue_tables?.filter((table) => table.status === 'available').length ?? 0
  const details = event.type_details || {}
  let summary = event.type_details_summary || {}
  if (!Object.keys(summary).length) {
    if (event.category === 'musical_night') summary = { artists: (details.music_artists || []).map((artist) => artist.name).filter(Boolean) }
    if (event.category === 'institution_fest') summary = { fest_name: details.fest_name, days: details.fest_schedule?.length || 0 }
    if (event.category === 'food_festival') summary = { stall_count: details.foodfest_stall_count, is_cashless: details.foodfest_is_cashless }
    if (event.category === 'sports_tournament') summary = { prize_pool: details.sport_prize_pool, sport_type: details.sport_type }
    if (event.category === 'cafe_night') summary = { dress_code: details.cafe_dress_code }
  }
  return { ...event, seats_available: seatsAvailable, tables_available: tablesAvailable, type_details_summary: summary }
}

export async function registerUser(payload) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(payload) })
}

export async function getCurrentUser() {
  return request('/auth/me')
}

export function logout() {
  localStorage.removeItem('eventspot_token')
}

function readStoredJson(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    localStorage.removeItem(key)
    return fallback
  }
}

export function getStoredProfile() {
  return readStoredJson('eventspot_profile', {})
}

export function saveStoredProfile(profile) {
  localStorage.setItem('eventspot_profile', JSON.stringify(profile))
  return profile
}

export function getWishlist() {
  const value = readStoredJson('eventspot_wishlist', [])
  return Array.isArray(value) ? value : []
}

export function toggleWishlist(eventId) {
  const current = new Set(getWishlist())
  if (current.has(eventId)) current.delete(eventId)
  else current.add(eventId)
  const next = [...current]
  localStorage.setItem('eventspot_wishlist', JSON.stringify(next))
  window.dispatchEvent(new Event('eventspot:wishlist'))
  return next
}

export function getNotificationPrefs() {
  return { newReleases: true, reminders: true, offers: false, ...readStoredJson('eventspot_notifications', {}) }
}

export function saveNotificationPrefs(prefs) {
  localStorage.setItem('eventspot_notifications', JSON.stringify(prefs))
  return prefs
}

export async function getEventTypes() {
  try {
    return await request('/events/types')
  } catch {
    return []
  }
}

export async function getSeatMap(event) {
  try {
    return withLocalSeatHolds(event.id, await request(`/events/${event.id}/seat-map`))
  } catch {
    const rows = event.seat_map_config?.rows || []
    return withLocalSeatHolds(event.id, {
      mode: event.seating_mode || 'none',
      config: event.seat_map_config,
      seats: rows.flatMap((row) => Array.from({ length: row.seats }, (_, index) => ({
        id: `${event.id}-${row.label}${index + 1}`,
        label: `${row.label}${index + 1}`,
        row: row.label,
        number: index + 1,
        category: row.category || 'standard',
        price_premium: 0,
        status: row.blocked?.includes(index + 1) ? 'blocked' : 'available',
      }))),
      tables: event.venue_tables || [],
    })
  }
}

function activeLocalHolds(eventId) {
  const holds = readStoredJson('eventspot_seat_holds', [])
  const now = Date.now()
  const active = Array.isArray(holds) ? holds.filter((hold) => hold.eventId === eventId && hold.expiresAt > now) : []
  if (active.length !== holds.length) localStorage.setItem('eventspot_seat_holds', JSON.stringify(active))
  return active
}

function withLocalSeatHolds(eventId, seatMap) {
  const bookings = readStoredJson('eventspot_bookings', [])
  const activeBookings = Array.isArray(bookings) ? bookings.filter((booking) => booking.event_id === eventId && booking.status !== 'cancelled') : []
  const bookedSeatLabels = new Set(activeBookings.flatMap((booking) => booking.seat_preferences?.seats || []))
  const bookedTables = new Set(activeBookings.map((booking) => booking.reserved_table_id).filter(Boolean))
  const holds = activeLocalHolds(eventId)
  const heldSeats = new Set(holds.flatMap((hold) => hold.seatIds || []))
  const heldTables = new Set(holds.map((hold) => hold.tableId).filter(Boolean))
  return {
    ...seatMap,
    seats: (seatMap.seats || []).map((seat) => ({
      ...seat,
      status: bookedSeatLabels.has(seat.label) ? 'reserved' : heldSeats.has(seat.id) && seat.status === 'available' ? 'held' : seat.status,
    })),
    tables: (seatMap.tables || []).map((table) => ({
      ...table,
      status: bookedTables.has(table.id) ? 'reserved' : heldTables.has(table.id) && table.status === 'available' ? 'held' : table.status,
    })),
  }
}

export async function holdSeats(eventId, payload) {
  try {
    if (!localStorage.getItem('eventspot_token')) await login()
    return request(`/events/${eventId}/seats/hold`, { method: 'POST', body: JSON.stringify(payload) })
  } catch (error) {
    const hold = { eventId, token: `DEMO-HOLD-${Date.now()}`, seatIds: payload.seat_ids || [], tableId: payload.table_id || '', expiresAt: Date.now() + 10 * 60 * 1000 }
    const holds = readStoredJson('eventspot_seat_holds', [])
    localStorage.setItem('eventspot_seat_holds', JSON.stringify([hold, ...(Array.isArray(holds) ? holds : [])]))
    return { hold_token: hold.token, hold_seconds: 600 }
  }
}

export async function releaseSeats(eventId, holdToken) {
  try {
    return await request(`/events/${eventId}/seats/release`, { method: 'POST', body: JSON.stringify({ hold_token: holdToken }) })
  } catch {
    const holds = readStoredJson('eventspot_seat_holds', [])
    localStorage.setItem('eventspot_seat_holds', JSON.stringify((Array.isArray(holds) ? holds : []).filter((hold) => hold.eventId !== eventId || hold.token !== holdToken)))
    return { released: true }
  }
}

export async function saveSeatMap(eventId, payload, portal = null) {
  if (portal === 'admin' || portal === 'host') {
    return portalRequest(`/${portal}/events/${eventId}/seat-map`, portal, { method: 'PATCH', body: JSON.stringify(payload) })
  }
  const adminAuth = getPortalAuth('admin')
  const hostAuth = getPortalAuth('host')
  if (adminAuth?.access_token) {
    return portalRequest(`/admin/events/${eventId}/seat-map`, 'admin', { method: 'PATCH', body: JSON.stringify(payload) })
  }
  if (hostAuth?.access_token) {
    return portalRequest(`/host/events/${eventId}/seat-map`, 'host', { method: 'PATCH', body: JSON.stringify(payload) })
  }
  return request(`/admin/events/${eventId}/seat-map`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export async function updateEvent(eventId, payload, portal = null) {
  if (portal === 'admin' || portal === 'host') {
    return portalRequest(`/${portal}/events/${eventId}`, portal, { method: 'PATCH', body: JSON.stringify(payload) })
  }
  const adminAuth = getPortalAuth('admin')
  const hostAuth = getPortalAuth('host')
  if (adminAuth?.access_token) {
    return portalRequest(`/admin/events/${eventId}`, 'admin', { method: 'PATCH', body: JSON.stringify(payload) })
  }
  if (hostAuth?.access_token) {
    return portalRequest(`/host/events/${eventId}`, 'host', { method: 'PATCH', body: JSON.stringify(payload) })
  }
  return request(`/events/${eventId}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export async function login(email = 'user@eventspot.in', password = 'EventSpot123') {
  const body = new URLSearchParams({ username: email, password })
  const res = await fetch(`${API_BASE}/auth/login`, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  if (!res.ok) throw new Error('Login failed')
  const data = await res.json()
  localStorage.setItem('eventspot_token', data.access_token)
  return data
}

export async function bookTicket(payload) {
  try {
    if (!localStorage.getItem('eventspot_token')) await login()
    return await request('/tickets/book', { method: 'POST', body: JSON.stringify(payload) })
  } catch {
    const event = demoEvents.find((e) => e.ticket_types.some((t) => t.id === payload.ticket_type_id)) || demoEvents[0]
    const ticket = event.ticket_types.find((t) => t.id === payload.ticket_type_id) || event.ticket_types[0]
    return {
      id: crypto.randomUUID(),
      event_id: event.id,
      ticket_type_id: ticket.id,
      quantity: payload.quantity,
      total_price: payload.total_price ?? ticket.price * payload.quantity,
      status: 'confirmed',
      qr_token: `EVENTSPOT|${event.id}|${Date.now()}|${crypto.randomUUID()}`,
      pdf_url: '#',
      booked_at: new Date().toISOString(),
      attendee: { name: payload.attendee_name, email: payload.attendee_email, phone: payload.attendee_phone },
      payment: payload.payment || null,
      coupon: payload.coupon || null,
      refund_policy: refundPolicyForEvent(event),
      seat_preferences: payload.seat_preferences || null,
      reserved_table_id: payload.reserved_table_id || null,
      event,
      ticket_type: ticket,
    }
  }
}

export function saveLocalBooking(booking) {
  const current = readStoredJson('eventspot_bookings', [])
  const rows = Array.isArray(current) ? current : []
  localStorage.setItem('eventspot_bookings', JSON.stringify([booking, ...rows]))
  return [booking, ...rows]
}

export async function myBookings() {
  try {
    return await request('/users/my-bookings')
  } catch {
    const rows = readStoredJson('eventspot_bookings', [])
    return Array.isArray(rows) ? rows : []
  }
}

export async function cancelBooking(bookingId) {
  try {
    return await request(`/users/bookings/${bookingId}/cancel`, { method: 'POST' })
  } catch {
    const rows = readStoredJson('eventspot_bookings', [])
    const updated = (Array.isArray(rows) ? rows : []).map((booking) => booking.id === bookingId ? {
      ...booking,
      status: 'cancelled',
      refund: computeRefund(booking),
    } : booking)
    localStorage.setItem('eventspot_bookings', JSON.stringify(updated))
    return updated.find((booking) => booking.id === bookingId)
  }
}

export async function getTicket(bookingId) {
  return request(`/tickets/${bookingId}`)
}

export async function adminStats() {
  try {
    return await request('/admin/stats')
  } catch {
    return { total_events: demoEvents.length, total_users: 1248, total_bookings: 932, revenue: 842500 }
  }
}

async function portalRequest(path, portal, options = {}) {
  const key = portal === 'admin' ? 'eventspot_admin_auth' : 'eventspot_host_auth'
  const auth = JSON.parse(localStorage.getItem(key) || '{}')
  const token = auth.access_token
  const res = await fetch(`${BACKEND_BASE}/api/portal${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || 'Portal request failed')
  return res.json()
}

export async function portalLogin(portal, email, password) {
  const res = await fetch(`${BACKEND_BASE}/api/portal/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ portal, email, password }),
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || 'Portal login failed')
  const data = await res.json()
  localStorage.setItem(portal === 'admin' ? 'eventspot_admin_auth' : 'eventspot_host_auth', JSON.stringify(data))
  return data
}

export function getPortalAuth(portal) {
  return readStoredJson(portal === 'admin' ? 'eventspot_admin_auth' : 'eventspot_host_auth', null)
}

export function portalLogout(portal) {
  localStorage.removeItem(portal === 'admin' ? 'eventspot_admin_auth' : 'eventspot_host_auth')
}

export async function portalAdminStats() {
  return portalRequest('/admin/stats', 'admin')
}

export async function portalAdminEvents() {
  return portalRequest('/admin/events', 'admin')
}

export async function portalHostEvents() {
  return portalRequest('/host/events', 'host')
}

export async function portalHostAnalytics() {
  return portalRequest('/host/analytics', 'host')
}

export async function getVenues() {
  return request('/venues')
}

export async function portalCreateHostEvent(payload) {
  return portalRequest('/host/events', 'host', { method: 'POST', body: JSON.stringify(payload) })
}

export async function portalRemoveEvent(portal, eventId) {
  return portalRequest(`/${portal}/events/${eventId}`, portal, { method: 'DELETE' })
}

export async function portalUpdateHostTickets(eventId, tickets) {
  return portalRequest(`/host/events/${eventId}/tickets`, 'host', { method: 'PUT', body: JSON.stringify(tickets) })
}

export async function portalHostAttendees(eventId) {
  return portalRequest(`/host/attendees/${eventId}`, 'host')
}

export function getEventShowtimes(event) {
  const configured = event.showtimes || event.type_details?.showtimes
  if (Array.isArray(configured) && configured.length) return configured
  const start = new Date(event.start_at)
  const venue = event.venue
  return [0, 1, 2].map((dayOffset) => {
    const date = new Date(start.getTime() + dayOffset * 86400000)
    return {
      id: `${event.id}-show-${dayOffset}`,
      venue_id: venue.id,
      venue_name: venue.name,
      city: venue.city,
      screen: dayOffset % 2 ? 'Auditorium 2' : 'Main Stage',
      starts_at: new Date(date.setHours(dayOffset ? 19 : start.getHours(), dayOffset ? 30 : start.getMinutes(), 0, 0)).toISOString(),
      language: event.type_details?.language || (event.category === 'musical_night' ? 'Hindi, English' : 'English'),
      format: event.seating_mode === 'reserved_seats' ? 'Reserved seating' : event.seating_mode === 'table_reservation' ? 'Table booking' : 'General entry',
    }
  })
}

export function getEventReviews(eventId) {
  const stored = readStoredJson('eventspot_reviews', {})
  return stored[eventId] || [
    { id: 'r1', name: 'Aarav M.', rating: 5, text: 'Smooth entry and great venue management.', created_at: new Date(Date.now() - 3 * 86400000).toISOString() },
    { id: 'r2', name: 'Nisha K.', rating: 4, text: 'Loved the lineup. Seat selection made planning easy.', created_at: new Date(Date.now() - 7 * 86400000).toISOString() },
  ]
}

export function saveEventReview(eventId, review) {
  const stored = readStoredJson('eventspot_reviews', {})
  const next = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...review }
  stored[eventId] = [next, ...(stored[eventId] || [])]
  localStorage.setItem('eventspot_reviews', JSON.stringify(stored))
  return stored[eventId]
}

export function createSupportTicket(payload) {
  const tickets = readStoredJson('eventspot_support_tickets', [])
  const ticket = { id: `ES-${Date.now().toString().slice(-6)}`, status: 'open', created_at: new Date().toISOString(), ...payload }
  localStorage.setItem('eventspot_support_tickets', JSON.stringify([ticket, ...(Array.isArray(tickets) ? tickets : [])]))
  return ticket
}

export function getSupportTickets() {
  const rows = readStoredJson('eventspot_support_tickets', [])
  return Array.isArray(rows) ? rows : []
}

export function refundPolicyForEvent(event) {
  const hours = (new Date(event.start_at).getTime() - Date.now()) / 3600000
  if (hours >= 48) return { refundable: true, percent: 90, label: '90% refund until 48 hours before start' }
  if (hours >= 24) return { refundable: true, percent: 50, label: '50% refund until 24 hours before start' }
  return { refundable: false, percent: 0, label: 'Cancellation closed within 24 hours of the event' }
}

export function computeRefund(booking) {
  const policy = booking.refund_policy || refundPolicyForEvent(booking.event)
  return {
    amount: Math.round(Number(booking.total_price || 0) * policy.percent / 100),
    status: policy.percent > 0 ? 'processing' : 'not_applicable',
    policy: policy.label,
    eta: policy.percent > 0 ? '5-7 business days' : '',
  }
}
