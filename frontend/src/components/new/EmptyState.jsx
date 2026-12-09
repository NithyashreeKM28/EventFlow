import { SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EmptyState({ title = 'Nothing here yet', message = 'Try changing filters or explore upcoming events.', actionLabel = 'Explore events', actionTo = '/events' }) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-black/5 bg-white p-10 text-center shadow-card dark:border-white/10 dark:bg-brand-900/20">
      <div className="absolute -left-16 -top-16 h-40 w-40 rounded-full bg-violetSpot/10 blur-3xl" />
      <div className="absolute -bottom-16 -right-16 h-40 w-40 rounded-full bg-coralSpot/10 blur-3xl" />
      <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-surface-muted text-violetSpot dark:bg-white/10">
        <SearchX />
      </div>
      <h2 className="relative mt-5 text-2xl font-black text-brand-900 dark:text-white">{title}</h2>
      <p className="relative mx-auto mt-2 max-w-md text-sm font-medium text-stone-500">{message}</p>
      {actionTo && <Link to={actionTo} className="relative mt-6 inline-flex rounded-2xl bg-violetSpot px-5 py-3 font-black text-white shadow-glow-brand">{actionLabel}</Link>}
    </div>
  )
}
