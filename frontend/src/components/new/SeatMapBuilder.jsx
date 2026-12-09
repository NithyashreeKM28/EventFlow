import { Download, Plus, Save, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { saveSeatMap } from '../../lib/api'
import SeatMapPicker from './SeatMapPicker'

export default function SeatMapBuilder({ event, portal, onSaved }) {
  const [mode, setMode] = useState(event.seating_mode || 'none')
  const [rows, setRows] = useState(event.seat_map_config?.rows || [])
  const [tables, setTables] = useState(event.venue_tables || [])
  const [draft, setDraft] = useState({ label: 'A', seats: 12, category: 'standard', blocked: [] })
  const [tableDraft, setTableDraft] = useState({ table_number: String(tables.length + 1), label: '', capacity: 2, category: 'standard', position_x: 50, position_y: 50 })
  const preview = useMemo(() => ({
    mode,
    config: { ...(event.seat_map_config || {}), rows },
    seats: rows.flatMap((row) => Array.from({ length: Number(row.seats) }, (_, i) => ({ id: `${row.label}${i + 1}`, row: row.label, number: i + 1, label: `${row.label}${i + 1}`, status: row.blocked?.includes(i + 1) ? 'blocked' : 'available', category: row.category }))),
    tables: tables.map((table, i) => ({ ...table, id: table.id || `new-${i}`, status: table.status || 'available' })),
  }), [event.seat_map_config, mode, rows, tables])

  function addRow() {
    if (!draft.label || Number(draft.seats) < 1) return
    setRows((current) => [...current.filter((row) => row.label !== draft.label.toUpperCase()), { ...draft, label: draft.label.toUpperCase(), seats: Number(draft.seats) }])
    setDraft((value) => ({ ...value, label: String.fromCharCode(value.label.toUpperCase().charCodeAt(0) + 1) }))
  }
  function addTable() {
    setTables((current) => [...current, { ...tableDraft, capacity: Number(tableDraft.capacity) }])
    setTableDraft((value) => ({ ...value, table_number: String(Number(value.table_number || 0) + 1), label: '' }))
  }
  function updateBlocked(rowLabel, value) {
    const blocked = [...new Set(value.split(',').map((number) => Number(number.trim())).filter((number) => Number.isInteger(number) && number > 0))]
    setRows((current) => current.map((row) => row.label === rowLabel ? { ...row, blocked } : row))
  }
  async function save() {
    try {
      const result = await saveSeatMap(event.id, { seating_mode: mode, seat_map_config: { ...(event.seat_map_config || {}), rows }, tables }, portal)
      toast.success('Seat layout saved')
      onSaved?.(result)
    } catch (error) {
      toast.error(error.message)
    }
  }
  function exportCsv() {
    const csv = ['row,seat_number,category', ...rows.flatMap((row) => Array.from({ length: row.seats }, (_, i) => `${row.label},${i + 1},${row.category}`))].join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    link.download = `${event.slug}-seat-map.csv`
    link.click()
  }

  return <div className="space-y-5">
    {event.venue?.type === 'auditorium' && mode === 'none' && <p className="rounded-2xl border border-violetSpot/20 bg-violetSpot/5 p-4 text-sm font-bold text-violetSpot">This is an auditorium event. Reserved seats are recommended so guests can choose a specific row and seat.</p>}
    <div className="grid gap-2 sm:grid-cols-3">{[['none', 'General admission'], ['reserved_seats', 'Reserved seats'], ['table_reservation', 'Table reservation']].map(([value, label]) => <button key={value} onClick={() => setMode(value)} className={`rounded-xl border px-4 py-3 text-sm font-black ${mode === value ? 'border-violetSpot bg-violetSpot text-white' : 'border-black/10 dark:border-white/10'}`}>{label}</button>)}</div>
    {mode === 'reserved_seats' && <div className="rounded-2xl bg-stone-50 p-4 dark:bg-white/5">
      <div className="grid gap-3 sm:grid-cols-[100px_1fr_1fr_auto]"><Input label="Row" value={draft.label} onChange={(label) => setDraft({ ...draft, label })} /><Input label="Seats" type="number" value={draft.seats} onChange={(seats) => setDraft({ ...draft, seats })} /><Select label="Category" value={draft.category} onChange={(category) => setDraft({ ...draft, category })} /><button onClick={addRow} className="mt-6 grid h-11 place-items-center rounded-xl bg-violetSpot px-4 text-white"><Plus /></button></div>
      <div className="mt-4 space-y-2">{rows.map((row) => <div key={row.label} className="grid items-center gap-3 rounded-xl bg-white p-3 sm:grid-cols-[1fr_220px_auto] dark:bg-white/10">
        <b>Row {row.label} · {row.seats} seats · {row.category}</b>
        <label className="text-xs font-bold text-stone-500">Blocked seat numbers<input value={(row.blocked || []).join(', ')} onChange={(e) => updateBlocked(row.label, e.target.value)} placeholder="e.g. 1, 4, 12" className="mt-1 h-9 w-full rounded-lg border border-black/10 px-2 text-ink" /></label>
        <button aria-label={`Remove row ${row.label}`} onClick={() => setRows(rows.filter((item) => item.label !== row.label))}><Trash2 size={17} /></button>
      </div>)}</div>
      <div className="mt-4 flex gap-2"><button className="builder-action"><Upload size={16} /> Import CSV</button><button onClick={exportCsv} className="builder-action"><Download size={16} /> Export CSV</button></div>
    </div>}
    {mode === 'table_reservation' && <div className="rounded-2xl bg-stone-50 p-4 dark:bg-white/5">
      <div className="grid gap-3 sm:grid-cols-4"><Input label="Number" value={tableDraft.table_number} onChange={(table_number) => setTableDraft({ ...tableDraft, table_number })} /><Input label="Label" value={tableDraft.label} onChange={(label) => setTableDraft({ ...tableDraft, label })} /><Input label="Capacity" type="number" value={tableDraft.capacity} onChange={(capacity) => setTableDraft({ ...tableDraft, capacity })} /><Select label="Category" value={tableDraft.category} onChange={(category) => setTableDraft({ ...tableDraft, category })} /></div>
      <button onClick={addTable} className="mt-4 builder-action"><Plus size={16} /> Add table</button>
    </div>}
    {mode !== 'none' && <SeatMapPicker seatMap={preview} quantity={1} selectedSeats={[]} selectedTable="" onSeatsChange={() => {}} onTableChange={() => {}} readOnly />}
    <button onClick={save} className="inline-flex items-center gap-2 rounded-xl bg-coralSpot px-5 py-3 font-black text-white"><Save size={18} /> Save layout</button>
  </div>
}

function Input({ label, value, onChange, type = 'text' }) {
  return <label className="text-xs font-bold text-stone-500">{label}<input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-sm text-ink dark:border-white/10" /></label>
}
function Select({ label, value, onChange }) {
  return <label className="text-xs font-bold text-stone-500">{label}<select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-sm text-ink"><option>standard</option><option>premium</option><option>vip</option><option>accessible</option><option>outdoor</option><option>bar</option></select></label>
}
