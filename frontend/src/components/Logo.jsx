import { Sparkles } from 'lucide-react'

export default function Logo({ compact = false }) {
  return (
    <span className="group inline-flex items-center gap-3">
      <span className="relative grid h-11 w-11 shrink-0 place-items-center">
        <span className="absolute inset-0 rounded-[1.35rem] bg-gradient-to-br from-violetSpot via-[#18B892] to-coralSpot shadow-[0_16px_38px_rgba(109,93,246,.32)] transition duration-300 group-hover:scale-105 group-hover:rotate-3" />
        <span className="absolute inset-0 rounded-[1.35rem] bg-gradient-to-br from-white/30 to-transparent opacity-70" />
        <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#fff8ea] bg-white text-coralSpot shadow-sm dark:border-[#0d0920]">
          <Sparkles size={11} strokeWidth={3} />
        </span>
        <span className="relative grid h-8 w-8 place-items-center rounded-2xl bg-white/18 ring-1 ring-white/35 backdrop-blur">
          <svg viewBox="0 0 32 32" aria-hidden="true" className="h-7 w-7 drop-shadow-sm">
            <path
              d="M16 3.7c-5.3 0-9.6 4.08-9.6 9.1 0 6.94 8.52 15.05 8.88 15.4a1.04 1.04 0 0 0 1.44 0c.36-.35 8.88-8.46 8.88-15.4 0-5.02-4.3-9.1-9.6-9.1Z"
              fill="white"
            />
            <path
              d="M21.4 12.15c-.62-1.28-1.95-2.25-4.3-2.25-2.92 0-4.8 1.44-4.8 3.58 0 2.02 1.42 2.88 4.22 3.38 1.62.3 2.1.62 2.1 1.22 0 .72-.68 1.12-1.92 1.12-1.45 0-2.45-.5-3.08-1.5l-2.05 1.55c.95 1.75 2.75 2.7 5.05 2.7 3.15 0 5.05-1.42 5.05-3.75 0-2.08-1.25-3.05-4.35-3.62-1.55-.28-1.98-.58-1.98-1.12 0-.62.62-1.02 1.68-1.02 1.15 0 1.9.42 2.4 1.25l1.98-1.54Z"
              fill="#6D5DF6"
            />
            <circle cx="21.55" cy="10.6" r="2.15" fill="#FF6B4A" />
          </svg>
        </span>
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-[1.35rem] font-black tracking-[-.04em] text-brand-900 dark:text-white">
            Sama<span className="shimmer-text">gama</span>
          </span>
          <span className="mt-1 hidden text-[10px] font-black uppercase tracking-[.22em] text-stone-400 sm:block">
            Premium gatherings
          </span>
        </span>
      )}
    </span>
  )
}
