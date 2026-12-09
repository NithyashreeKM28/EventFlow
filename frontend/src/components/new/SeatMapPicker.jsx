import { Check, Clock3, Info, UsersRound, X } from 'lucide-react'
import { useMemo } from 'react'

const statusStyles = {
  available: 'border-[#0F6E56] bg-[#E1F5EE] text-[#085041] hover:-translate-y-0.5',
  selected: 'border-[#534AB7] bg-[#534AB7] text-white ring-4 ring-[#534AB7]/20',
  held: 'cursor-not-allowed border-[#854F0B] bg-[#FAEEDA] text-[#854F0B]',
  booked: 'cursor-not-allowed border-[#B4B2A9] bg-[#F1EFE8] text-[#888780]',
  reserved: 'cursor-not-allowed border-[#B4B2A9] bg-[#F1EFE8] text-[#888780]',
  blocked: 'cursor-not-allowed border-[#B4B2A9] bg-[#F1EFE8] text-[#888780]',
}

export default function SeatMapPicker({ seatMap, quantity, selectedSeats, selectedTable, onSeatsChange, onTableChange, readOnly = false }) {
  if (!seatMap || seatMap.mode === 'none') return null
  return (
    <div className="premium-panel mt-6 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Choose your place</p>
          <h2 className="mt-1 text-xl font-black">{seatMap.mode === 'reserved_seats' ? 'Select your seats' : 'Reserve a table'}</h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-violetSpot/10 px-3 py-1 text-xs font-bold text-violetSpot"><Clock3 size={14} /> Held for 10 min</span>
      </div>
      {seatMap.mode === 'reserved_seats'
        ? <SeatGrid seats={seatMap.seats || []} quantity={quantity} selected={selectedSeats} onChange={onSeatsChange} readOnly={readOnly} />
        : <TablePlan config={seatMap.config} tables={seatMap.tables || []} selected={selectedTable} onChange={onTableChange} readOnly={readOnly} />}
    </div>
  )
}

function SeatGrid({ seats, quantity, selected, onChange, readOnly }) {
  const rows = useMemo(() => Object.entries(seats.reduce((acc, seat) => ({ ...acc, [seat.row]: [...(acc[seat.row] || []), seat] }), {})), [seats])
  const maxSeats = Math.max(0, ...rows.map(([, row]) => row.length))
  function toggle(seat) {
    if (readOnly || seat.status !== 'available') return
    if (selected.includes(seat.id)) onChange(selected.filter((id) => id !== seat.id))
    else if (selected.length < quantity) onChange([...selected, seat.id])
  }
  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
        {['standard', 'premium', 'vip'].map((tier) => <span key={tier} className="rounded-full bg-white px-3 py-1 capitalize shadow-sm dark:bg-white/10">{tier} {tierPremium(tier) ? `+₹${tierPremium(tier)}` : 'base'}</span>)}
      </div>
      <div className="mt-6 overflow-x-auto pb-3">
        <div className="min-w-max">
          <div className="mx-auto mb-7 w-3/4 rounded-b-[40%] border-t-4 border-violetSpot/70 pt-2 text-center text-[10px] font-black tracking-[.35em] text-stone-400">STAGE</div>
          <div className="grid gap-1 text-center text-[10px] font-bold text-stone-400" style={{ gridTemplateColumns: `24px repeat(${maxSeats}, 28px)` }}>
            <span />
            {Array.from({ length: maxSeats }, (_, i) => <span key={i}>{i + 1}</span>)}
          </div>
          <div className="mt-1 space-y-1">
            {rows.map(([label, row]) => <div key={label} className="grid gap-1" style={{ gridTemplateColumns: `24px repeat(${maxSeats}, 28px)` }}>
              <span className="grid place-items-center text-xs font-black">{label}</span>
              {row.map((seat) => {
                const state = selected.includes(seat.id) ? 'selected' : seat.status
                return <button title={state === 'held' ? 'Someone is selecting this seat' : `${seat.label} · ${seat.category}`} key={seat.id} onClick={() => toggle(seat)} disabled={readOnly || !['available', 'selected'].includes(state)} className={`relative grid h-7 w-7 place-items-center rounded-md border text-[9px] font-black transition ${statusStyles[state]}`}>{state === 'blocked' ? <X size={12} /> : seat.number}</button>
              })}
            </div>)}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
        {Object.entries({ Available: 'available', Selected: 'selected', Held: 'held', Booked: 'booked' }).map(([label, state]) => <span key={label} className="inline-flex items-center gap-1.5"><i className={`h-3 w-3 rounded border ${statusStyles[state]}`} />{label}</span>)}
      </div>
      <p className="mt-4 rounded-xl bg-stone-100 px-4 py-3 text-sm font-bold dark:bg-white/10">{selected.length ? `${selected.length} of ${quantity} seats selected` : `Select ${quantity} seat${quantity > 1 ? 's' : ''} to continue`}</p>
    </>
  )
}

function tierPremium(category) {
  return { vip: 400, premium: 200, standard: 0 }[category] || 0
}

function TablePlan({ config, tables, selected, onChange, readOnly }) {
  const table = tables.find((item) => item.id === selected)
  return (
    <>
      <div className="relative mt-5 aspect-[16/9] min-h-72 overflow-hidden rounded-2xl border border-black/10 bg-stone-100 dark:border-white/10 dark:bg-[#17151f]">
        {config?.floor_plan_url
          ? <img src={config.floor_plan_url} alt="Venue floor plan" className="absolute inset-0 h-full w-full object-contain" />
          : <div className="absolute inset-0 grid place-items-center text-center text-sm font-semibold text-stone-400"><div><UsersRound className="mx-auto mb-2" />Interactive floor plan</div></div>}
        {tables.map((item, index) => {
          const state = selected === item.id ? 'selected' : item.status
          const size = Math.min(80, Math.max(40, 32 + item.capacity * 6))
          return <button title={`${item.label || `Table ${item.table_number}`} · ${item.capacity} guests`} key={item.id} disabled={readOnly || item.status !== 'available'} onClick={() => onChange(item.id)} style={{ left: `${item.position_x ?? 20 + index * 16}%`, top: `${item.position_y ?? 30 + (index % 2) * 28}%`, width: size, height: size }} className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 text-xs font-black shadow-lg transition ${statusStyles[state]}`}>{selected === item.id ? <Check className="mx-auto" size={17} /> : item.table_number}</button>
        })}
      </div>
      {table && <div className="mt-4 rounded-2xl border border-violetSpot/25 bg-violetSpot/5 p-4">
        <div className="flex items-start justify-between"><div><p className="font-black">{table.label || `Table ${table.table_number}`}</p><p className="mt-1 text-sm text-stone-500">Capacity {table.capacity} · {table.category}</p></div><Check className="text-violetSpot" /></div>
        {table.min_spend != null && <p className="mt-3 flex items-center gap-2 text-sm font-semibold"><Info size={16} /> Minimum spend ₹{Number(table.min_spend).toLocaleString('en-IN')}</p>}
      </div>}
    </>
  )
}
