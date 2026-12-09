import { Link, NavLink } from 'react-router-dom'
import { CalendarDays, Layers3, LogIn, Map, Moon, ShieldCheck, Sun, Ticket, UserCog } from 'lucide-react'
import { useEffect, useState } from 'react'
import Logo from './Logo'

const nav = [
  ['Events', '/events', CalendarDays],
  ['Advanced', '/advanced', Layers3],
  ['Map', '/map', Map],
  ['Bookings', '/profile', Ticket],
  ['Login', '/login', LogIn],
  ['Admin', '/admin', ShieldCheck],
  ['Host', '/host', UserCog],
]

export default function Layout({ children }) {
  const [dark, setDark] = useState(() => localStorage.getItem('eventspot_dark') === 'true')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('eventspot_dark', String(dark))
  }, [dark])

  return (
    <div className="min-h-screen bg-surface text-ink dark:bg-[#0d0920] dark:text-stone-50">
      <header className="sticky top-0 z-40 border-b border-white/50 bg-[#fff8ea]/72 shadow-[0_10px_40px_rgba(20,17,31,.08)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0d0920]/78">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="rounded-2xl outline-none ring-violetSpot/20 transition focus:ring-4">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map(([label, href, Icon]) => (
              <NavLink key={href} to={href} className={({ isActive }) => `flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-bold transition ${isActive ? 'bg-violetSpot text-white shadow-glow-brand' : 'text-stone-600 hover:bg-white hover:text-brand-900 hover:shadow-sm dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-white'}`}>
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </nav>
          <button aria-label="Toggle dark mode" onClick={() => setDark((v) => !v)} className="grid h-11 w-11 place-items-center rounded-2xl border border-black/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-card dark:border-white/10 dark:bg-white/10">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>
      {children}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-7 border-t border-black/10 bg-white md:hidden dark:border-white/10 dark:bg-[#17151f]">
        {nav.map(([label, href, Icon]) => (
          <NavLink key={href} to={href} className={({ isActive }) => `flex flex-col items-center gap-1 py-2 text-[11px] font-bold ${isActive ? 'text-violetSpot dark:text-[#bcb5ff]' : 'text-stone-500'}`}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
