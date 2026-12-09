import {
  Building2, CalendarDays, Coffee, Cpu, GraduationCap, Headphones, MapPinned, Mic2,
  Music2, Network, Paintbrush, Palette, School, Smile, Trophy, Utensils, UtensilsCrossed,
} from 'lucide-react'

export const eventTypeMeta = {
  music: ['Music', Headphones, '#6D28D9'],
  tech: ['Tech', Cpu, '#1E40AF'],
  food: ['Food', Utensils, '#B91C1C'],
  art: ['Art', Paintbrush, '#0E7490'],
  comedy: ['Comedy', Smile, '#B45309'],
  sports: ['Sports', Trophy, '#15803D'],
  college: ['College', GraduationCap, '#2563EB'],
  networking: ['Networking', Network, '#0F766E'],
  cafe_night: ['Cafe night', Coffee, '#C2410C'],
  musical_night: ['Musical night', Music2, '#1D4ED8'],
  institution_fest: ['Institution fest', School, '#047857'],
  open_mic: ['Open mic', Mic2, '#7C3AED'],
  rooftop_party: ['Rooftop party', Building2, '#B45309'],
  food_festival: ['Food festival', UtensilsCrossed, '#B91C1C'],
  art_exhibition: ['Art exhibition', Palette, '#0E7490'],
  sports_tournament: ['Sports tournament', Trophy, '#15803D'],
  other: ['Event', CalendarDays, '#374151'],
}

export default function EventTypeIcon({ category, size = 18, className = '' }) {
  const [, Icon = MapPinned] = eventTypeMeta[category] || eventTypeMeta.other
  return <Icon size={size} className={className} />
}

export function eventTypeLabel(category) {
  return (eventTypeMeta[category] || [category?.replaceAll('_', ' ') || 'Event'])[0]
}

export function eventTypeColor(category) {
  return (eventTypeMeta[category] || eventTypeMeta.other)[2]
}
