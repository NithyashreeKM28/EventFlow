import { Facebook, Mail, MessageSquareText, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, registerUser, saveStoredProfile } from '../lib/api'

const initial = { name: '', email: 'user@eventspot.in', phone: '', password: 'EventSpot123', otp: '' }

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [method, setMethod] = useState('email')
  const [values, setValues] = useState(initial)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  function setField(key, value) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setStatus('')
    setLoading(true)
    try {
      if (method === 'email') {
        if (mode === 'register') {
          await registerUser({ name: values.name, email: values.email, phone: values.phone || null, password: values.password })
        }
        await login(values.email, values.password)
        saveStoredProfile({ name: values.name || 'Demo User', email: values.email, phone: values.phone, addresses: [], cards: [], preferences: { city: 'Bengaluru', categories: [] } })
        navigate('/profile')
      } else if (method === 'otp') {
        if (!values.otp) {
          setStatus('Demo OTP sent. Enter 123456 to continue.')
        } else if (values.otp === '123456') {
          saveStoredProfile({ name: values.name || 'Phone user', email: values.email, phone: values.phone, addresses: [], cards: [], preferences: { city: 'Bengaluru', categories: [] } })
          navigate('/profile')
        } else {
          setStatus('Use demo OTP 123456.')
        }
      } else {
        saveStoredProfile({ name: `${method === 'google' ? 'Google' : 'Facebook'} user`, email: values.email, phone: values.phone, addresses: [], cards: [], preferences: { city: 'Bengaluru', categories: [] } })
        navigate('/profile')
      }
    } catch (error) {
      setStatus(error.message || 'Could not sign in')
    } finally {
      setLoading(false)
    }
  }

  return <main className="premium-page grid min-h-screen place-items-center px-4 py-10">
    <section className="premium-panel grid w-full max-w-5xl overflow-hidden md:grid-cols-[.9fr_1.1fr]">
      <div className="bg-brand-900 p-8 text-white">
        <ShieldCheck size={34} className="text-accent-200" />
        <h1 className="mt-5 text-4xl font-black">Your EventSpot account</h1>
        <p className="mt-3 text-white/70">Book faster, save addresses and cards, keep your wishlist, and get reminders before events start.</p>
        <div className="mt-8 grid gap-3 text-sm font-bold text-white/75">
          <p>Secure email login and registration</p>
          <p>Phone OTP flow ready for SMS gateway integration</p>
          <p>Google and Facebook entry points for OAuth setup</p>
        </div>
      </div>
      <form onSubmit={submit} className="p-6 md:p-8">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-stone-100 p-1 dark:bg-white/10">
          {['login', 'register'].map((item) => <button key={item} type="button" onClick={() => setMode(item)} className={`h-11 rounded-xl text-sm font-black capitalize ${mode === item ? 'bg-white text-brand-900 shadow-sm dark:bg-brand-500 dark:text-white' : 'text-stone-500'}`}>{item}</button>)}
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          <MethodButton active={method === 'email'} icon={Mail} label="Email" onClick={() => setMethod('email')} />
          <MethodButton active={method === 'otp'} icon={MessageSquareText} label="Phone OTP" onClick={() => setMethod('otp')} />
          <MethodButton active={method === 'google'} label="Google" onClick={() => setMethod('google')} />
          <MethodButton active={method === 'facebook'} icon={Facebook} label="Facebook" onClick={() => setMethod('facebook')} />
        </div>

        <div className="mt-6 grid gap-3">
          {mode === 'register' && <input className="premium-input" value={values.name} onChange={(event) => setField('name', event.target.value)} placeholder="Full name" />}
          <input className="premium-input" value={values.email} onChange={(event) => setField('email', event.target.value)} placeholder="Email address" type="email" />
          {(mode === 'register' || method === 'otp') && <input className="premium-input" value={values.phone} onChange={(event) => setField('phone', event.target.value)} placeholder="Phone number" />}
          {method === 'email' && <input className="premium-input" value={values.password} onChange={(event) => setField('password', event.target.value)} placeholder="Password" type="password" />}
          {method === 'otp' && <input className="premium-input" value={values.otp} onChange={(event) => setField('otp', event.target.value)} placeholder="OTP code" />}
        </div>
        {status && <p className="mt-4 rounded-2xl bg-stone-100 p-3 text-sm font-bold text-stone-600 dark:bg-white/10 dark:text-stone-200">{status}</p>}
        <button disabled={loading} className="mt-6 h-12 w-full rounded-xl bg-violetSpot font-black text-white shadow-glow-brand disabled:opacity-60">{loading ? 'Please wait...' : method === 'otp' && !values.otp ? 'Send OTP' : 'Continue'}</button>
      </form>
    </section>
  </main>
}

function MethodButton({ active, icon: Icon, label, onClick }) {
  return <button type="button" onClick={onClick} className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-black ${active ? 'border-violetSpot bg-violetSpot text-white' : 'border-black/10 bg-white text-stone-600 dark:border-white/10 dark:bg-white/10 dark:text-stone-200'}`}>
    {Icon ? <Icon size={16} /> : <span className="text-base">G</span>}{label}
  </button>
}
