import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { updateEvent } from '../../lib/api'
import EventTypeIcon, { eventTypeLabel } from './EventTypeIcon'

const optionalNumber = z.preprocess((value) => value === '' || value == null ? undefined : Number(value), z.number().nonnegative().optional())
const optionalUrl = z.union([z.literal(''), z.string().url()]).optional()
const schemas = {
  cafe_night: z.object({ cafe_dress_code: z.string().optional(), cafe_min_age: optionalNumber, cafe_cuisine_tags: z.string().optional(), cafe_seating_note: z.string().optional() }),
  musical_night: z.object({ music_genre_tags: z.string().optional(), music_artists: z.string().optional(), music_setlist: z.string().optional(), music_has_bar: z.boolean().optional(), music_standing_zones: z.string().optional() }),
  institution_fest: z.object({ fest_name: z.string().optional(), fest_college_name: z.string().optional(), fest_is_multi_day: z.boolean().optional(), fest_schedule: z.string().optional(), fest_stall_map_url: optionalUrl, fest_competitions: z.string().optional(), fest_college_only: z.boolean().optional() }),
  open_mic: z.object({ openmic_genre: z.string().optional(), openmic_slot_duration_min: optionalNumber, openmic_max_performers: optionalNumber, openmic_registration_link: optionalUrl }),
  rooftop_party: z.object({ rooftop_view_description: z.string().optional(), rooftop_weather_contingency: z.string().optional(), rooftop_dress_code: z.string().optional() }),
  food_festival: z.object({ foodfest_cuisine_types: z.string().optional(), foodfest_stall_count: optionalNumber, foodfest_is_cashless: z.boolean().optional(), foodfest_token_info: z.string().optional() }),
  art_exhibition: z.object({ art_artist_names: z.string().optional(), art_medium_types: z.string().optional(), art_is_interactive: z.boolean().optional(), art_guided_tour_times: z.string().optional(), art_for_sale: z.boolean().optional() }),
  sports_tournament: z.object({ sport_type: z.string().optional(), sport_format: z.string().optional(), sport_prize_pool: optionalNumber, sport_registration_deadline: z.string().optional(), sport_team_size: optionalNumber, sport_live_stream_url: optionalUrl }),
}

const fields = {
  cafe_night: [['cafe_dress_code', 'Dress code'], ['cafe_min_age', 'Minimum age', 'number'], ['cafe_cuisine_tags', 'Cuisine tags', 'tags'], ['cafe_seating_note', 'Seating note', 'textarea']],
  musical_night: [['music_genre_tags', 'Genre tags', 'tags'], ['music_artists', 'Artist lineup', 'json'], ['music_setlist', 'Setlist', 'tags'], ['music_has_bar', 'Bar available', 'checkbox'], ['music_standing_zones', 'Standing zones', 'json']],
  institution_fest: [['fest_name', 'Fest name'], ['fest_college_name', 'College name'], ['fest_is_multi_day', 'Multi-day fest', 'checkbox'], ['fest_schedule', 'Schedule', 'json'], ['fest_stall_map_url', 'Stall map URL', 'url'], ['fest_competitions', 'Competitions', 'json'], ['fest_college_only', 'College only', 'checkbox']],
  open_mic: [['openmic_genre', 'Performance genre'], ['openmic_slot_duration_min', 'Slot duration (minutes)', 'number'], ['openmic_max_performers', 'Maximum performers', 'number'], ['openmic_registration_link', 'Registration link', 'url']],
  rooftop_party: [['rooftop_view_description', 'View description', 'textarea'], ['rooftop_weather_contingency', 'Weather contingency', 'textarea'], ['rooftop_dress_code', 'Dress code']],
  food_festival: [['foodfest_cuisine_types', 'Cuisine types', 'tags'], ['foodfest_stall_count', 'Stall count', 'number'], ['foodfest_is_cashless', 'Cashless festival', 'checkbox'], ['foodfest_token_info', 'Token information', 'textarea']],
  art_exhibition: [['art_artist_names', 'Artist names', 'tags'], ['art_medium_types', 'Medium types', 'tags'], ['art_is_interactive', 'Interactive exhibition', 'checkbox'], ['art_guided_tour_times', 'Guided tour times', 'tags'], ['art_for_sale', 'Works for sale', 'checkbox']],
  sports_tournament: [['sport_type', 'Sport type'], ['sport_format', 'Tournament format'], ['sport_prize_pool', 'Prize pool', 'number'], ['sport_registration_deadline', 'Registration deadline', 'datetime-local'], ['sport_team_size', 'Team size', 'number'], ['sport_live_stream_url', 'Live stream URL', 'url']],
}

const categories = Object.keys(fields)
const listFields = new Set(['cafe_cuisine_tags', 'music_genre_tags', 'music_setlist', 'foodfest_cuisine_types', 'art_artist_names', 'art_medium_types', 'art_guided_tour_times'])
const jsonFields = new Set(['music_artists', 'music_standing_zones', 'fest_schedule', 'fest_competitions'])

function defaults(details = {}) {
  const result = { ...details }
  for (const key of listFields) result[key] = (details[key] || []).join(', ')
  for (const key of jsonFields) result[key] = details[key]?.length ? JSON.stringify(details[key], null, 2) : ''
  if (details.sport_registration_deadline) result.sport_registration_deadline = details.sport_registration_deadline.slice(0, 16)
  return result
}

export default function TypeDetailsForm({ event, portal, onSaved }) {
  const [category, setCategory] = useState(categories.includes(event.category) ? event.category : 'cafe_night')
  const form = useForm({ resolver: zodResolver(schemas[category]), defaultValues: defaults(event.type_details) })
  useEffect(() => {
    setCategory(categories.includes(event.category) ? event.category : 'cafe_night')
    form.reset(defaults(event.type_details))
  }, [event.id])
  useEffect(() => form.reset(category === event.category ? defaults(event.type_details) : {}), [category])

  async function submit(values) {
    try {
      const typeDetails = { ...values }
      for (const key of listFields) if (key in typeDetails) typeDetails[key] = typeDetails[key] ? typeDetails[key].split(',').map((item) => item.trim()).filter(Boolean) : null
      for (const key of jsonFields) if (key in typeDetails) typeDetails[key] = typeDetails[key] ? JSON.parse(typeDetails[key]) : null
      if (typeDetails.sport_registration_deadline === '') typeDetails.sport_registration_deadline = null
      const saved = await updateEvent(event.id, { category, type_details: typeDetails }, portal)
      toast.success('Type details saved')
      onSaved?.(saved)
    } catch (error) {
      toast.error(error instanceof SyntaxError ? 'Check the JSON fields for formatting errors' : error.message)
    }
  }

  return <motion.form key={category} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onSubmit={form.handleSubmit(submit)} className="space-y-5">
    <label className="block text-sm font-bold">Category
      <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-black/10 bg-white px-3 text-ink dark:border-white/10">
        {categories.map((value) => <option key={value} value={value}>{eventTypeLabel(value)}</option>)}
      </select>
    </label>
    <div className="flex items-center gap-3 rounded-2xl bg-violetSpot/10 p-4 text-violetSpot"><EventTypeIcon category={category} size={24} /><div><p className="font-black">{eventTypeLabel(category)}</p><p className="text-sm opacity-75">All fields are optional.</p></div></div>
    <div className="grid gap-4 md:grid-cols-2">
      {fields[category].map(([name, label, type = 'text']) => <FormField key={name} name={name} label={label} type={type} form={form} />)}
    </div>
    <button disabled={form.formState.isSubmitting} className="rounded-xl bg-coralSpot px-5 py-3 font-black text-white disabled:opacity-60">Save type details</button>
  </motion.form>
}

function FormField({ name, label, type, form }) {
  const error = form.formState.errors[name]?.message
  if (type === 'checkbox') return <label className="flex min-h-14 items-center gap-3 rounded-xl border border-black/10 p-4 font-bold dark:border-white/10"><input type="checkbox" {...form.register(name)} className="h-5 w-5 accent-[#534AB7]" />{label}</label>
  const shared = { ...form.register(name), className: 'mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-ink dark:border-white/10' }
  return <label className={`${['textarea', 'json'].includes(type) ? 'md:col-span-2' : ''} text-sm font-bold`}>{label}{type === 'tags' && <span className="ml-2 text-xs font-normal text-stone-400">comma separated</span>}{type === 'json' && <span className="ml-2 text-xs font-normal text-stone-400">JSON array</span>}
    {['textarea', 'json'].includes(type) ? <textarea rows={type === 'json' ? 6 : 3} {...shared} /> : <input type={type} {...shared} />}
    {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
  </label>
}
