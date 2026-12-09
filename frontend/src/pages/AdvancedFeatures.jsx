import { Bell, Crown, Film, Gift, Globe2, Languages, MessageCircle, MonitorSmartphone, Sparkles, Ticket, WalletCards } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EventCard from '../components/EventCard'
import { bookingAssistantReply, formatMoney, getEvents, getLoyalty, getRecommendations, getReminders, getStreamPurchases, giftCards, purchaseStream, scheduleReminder, streamCatalog, supportedCurrencies, supportedLanguages, syncState } from '../lib/api'

export default function AdvancedFeatures() {
  const [events, setEvents] = useState([])
  const [recommended, setRecommended] = useState([])
  const [loyalty, setLoyalty] = useState(() => getLoyalty())
  const [streams, setStreams] = useState(() => getStreamPurchases())
  const [reminders, setReminders] = useState(() => getReminders())
  const [currency, setCurrency] = useState('INR')
  const [language, setLanguage] = useState('en')
  const [chat, setChat] = useState([{ from: 'assistant', text: 'Tell me a city, genre, budget, or mood and I will suggest an event.' }])
  const [message, setMessage] = useState('')

  useEffect(() => {
    getEvents({ sort: 'relevance' }).then(setEvents)
    getRecommendations().then(setRecommended)
  }, [])

  const synced = useMemo(() => syncState(), [])

  function rentStream(item) {
    setStreams([purchaseStream(item), ...streams])
    setLoyalty(getLoyalty())
  }

  function remind(event) {
    setReminders([scheduleReminder(event, 60), ...reminders])
  }

  function sendChat(event) {
    event.preventDefault()
    if (!message.trim()) return
    const reply = bookingAssistantReply(message, events)
    setChat((rows) => [...rows, { from: 'user', text: message }, { from: 'assistant', text: reply.text, event: reply.event }])
    setMessage('')
  }

  return <main className="premium-page min-h-screen px-4 py-10 pb-24">
    <section className="mx-auto max-w-7xl">
      <div className="rounded-[2rem] bg-brand-900 p-8 text-white shadow-card">
        <p className="eyebrow text-accent-200">EventSpot Plus</p>
        <h1 className="mt-2 font-display text-4xl font-black md:text-5xl">Smarter booking, rewards, reminders, and streaming</h1>
        <p className="mt-3 max-w-3xl text-white/70">Customer features only: personalized recommendations, chat-based discovery, gift cards, loyalty, reminders, streaming rentals, multi-platform sync, and locale preferences.</p>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-4">
        <Metric icon={Crown} label="Membership" value={loyalty.tier.name} />
        <Metric icon={Sparkles} label="Reward points" value={loyalty.points.toLocaleString('en-IN')} />
        <Metric icon={Ticket} label="Reminders" value={reminders.length} />
        <Metric icon={Film} label="Streams" value={streams.length} />
      </div>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="premium-card p-5">
          <h2 className="flex items-center gap-2 text-2xl font-black"><Sparkles size={22} />Recommended for you</h2>
          <p className="mt-1 text-sm font-semibold text-stone-500">Based on your wishlist, booking history, city, categories, and upcoming event dates.</p>
          <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {recommended.map((event) => <div key={event.id}>
              <EventCard event={event} />
              <div className="mt-2 flex items-center justify-between rounded-xl bg-stone-100 px-3 py-2 text-xs font-black dark:bg-white/10">
                <span>Match {event.recommendation_score}</span>
                <button onClick={() => remind(event)} className="text-violetSpot">Remind me</button>
              </div>
            </div>)}
          </div>
        </div>
        <ChatbotPanel chat={chat} message={message} setMessage={setMessage} sendChat={sendChat} />
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <StreamingPanel streams={streams} rentStream={rentStream} currency={currency} />
        <RewardsPanel loyalty={loyalty} reminders={reminders} synced={synced} />
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="premium-card p-5">
          <h2 className="flex items-center gap-2 text-2xl font-black"><WalletCards size={22} />Gift cards and vouchers</h2>
          <div className="mt-5 grid gap-3">
            {giftCards.map((card) => <div key={card.code} className="flex items-center justify-between rounded-xl border border-black/10 p-3 dark:border-white/10">
              <span className="flex items-center gap-2 font-black"><Gift size={17} />{card.code}</span>
              <span className="text-sm font-bold text-stone-500">{formatMoney(card.balance, currency)}</span>
            </div>)}
          </div>
        </div>
        <div className="premium-card p-5">
          <h2 className="flex items-center gap-2 text-2xl font-black"><Globe2 size={22} />Currency and language</h2>
          <label className="mt-4 block text-sm font-bold">Currency<select value={currency} onChange={(event) => setCurrency(event.target.value)} className="premium-input mt-2 w-full">{supportedCurrencies.map((item) => <option key={item.code}>{item.code}</option>)}</select></label>
          <label className="mt-4 block text-sm font-bold">Language<select value={language} onChange={(event) => setLanguage(event.target.value)} className="premium-input mt-2 w-full">{supportedLanguages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
          <p className="mt-4 rounded-xl bg-stone-100 p-3 text-sm font-bold dark:bg-white/10"><Languages className="mr-2 inline" size={16} />Selected language: {supportedLanguages.find((item) => item.code === language)?.label}</p>
        </div>
      </section>
    </section>
  </main>
}

function ChatbotPanel({ chat, message, setMessage, sendChat }) {
  return <aside className="premium-card p-5">
    <h2 className="flex items-center gap-2 text-xl font-black"><MessageCircle size={20} />Booking assistant</h2>
    <div className="mt-4 h-80 overflow-y-auto rounded-2xl bg-stone-100 p-4 dark:bg-white/10">
      {chat.map((row, index) => <div key={index} className={`mb-3 max-w-[85%] rounded-2xl p-3 text-sm font-bold ${row.from === 'user' ? 'ml-auto bg-violetSpot text-white' : 'bg-white dark:bg-brand-900/40'}`}>
        <p>{row.text}</p>
        {row.event && <Link to={`/events/${row.event.slug}`} className="mt-2 inline-block text-brand-500">View event</Link>}
      </div>)}
    </div>
    <form onSubmit={sendChat} className="mt-3 flex gap-2">
      <input value={message} onChange={(event) => setMessage(event.target.value)} className="premium-input min-w-0 flex-1" placeholder="Try: music in Bengaluru" />
      <button className="rounded-xl bg-brand-500 px-4 font-black text-white">Send</button>
    </form>
  </aside>
}

function StreamingPanel({ streams, rentStream, currency }) {
  return <div className="premium-card p-5">
    <h2 className="flex items-center gap-2 text-2xl font-black"><Film size={22} />Streaming rentals</h2>
    <div className="mt-5 grid gap-4">
      {streamCatalog.map((item) => <article key={item.id} className="grid gap-4 rounded-2xl border border-black/10 p-3 md:grid-cols-[120px_1fr_auto] dark:border-white/10">
        <img src={item.image} alt="" className="h-24 w-full rounded-xl object-cover md:h-full" />
        <div><p className="font-black">{item.title}</p><p className="mt-1 text-sm text-stone-500">{item.language} · {item.expires_in}</p><p className="mt-2 font-black text-brand-500">{item.type === 'rent' ? 'Rent' : 'Buy'} {formatMoney(item.price, currency)}</p></div>
        <button onClick={() => rentStream(item)} className="h-11 rounded-xl bg-brand-500 px-4 font-black text-white">Purchase</button>
      </article>)}
    </div>
    {streams.length > 0 && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-black text-emerald-700">{streams.length} streaming entitlement{streams.length > 1 ? 's' : ''} active</p>}
  </div>
}

function RewardsPanel({ loyalty, reminders, synced }) {
  return <div className="premium-card p-5">
    <h2 className="flex items-center gap-2 text-2xl font-black"><Bell size={22} />Rewards, reminders, and sync</h2>
    <div className="mt-4 rounded-2xl bg-violetSpot p-5 text-white">
      <p className="text-sm font-black uppercase tracking-[.2em] text-white/70">{loyalty.tier.name} member</p>
      <p className="mt-2 text-4xl font-black">{loyalty.points.toLocaleString('en-IN')} pts</p>
    </div>
    <div className="mt-4 grid gap-2">{synced.map((item) => <p key={item.platform} className="flex justify-between rounded-xl bg-stone-100 p-3 text-sm font-bold dark:bg-white/10"><span><MonitorSmartphone className="mr-2 inline" size={16} />{item.platform}</span><span>{item.lastSync}</span></p>)}</div>
    <div className="mt-4 grid gap-2">{reminders.slice(0, 3).map((reminder) => <p key={reminder.id} className="rounded-xl border border-black/10 p-3 text-sm font-bold dark:border-white/10">{reminder.title}</p>)}</div>
  </div>
}

function Metric({ icon: Icon, label, value }) {
  return <div className="premium-card p-5"><Icon className="text-violetSpot" /><p className="mt-4 text-sm font-bold text-stone-500">{label}</p><p className="text-2xl font-black">{value}</p></div>
}
