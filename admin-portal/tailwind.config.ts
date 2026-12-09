import type { Config } from 'tailwindcss'
export default { darkMode: 'class', content: ['./index.html','./src/**/*.{ts,tsx}'], theme: { extend: { colors: { portal: { navy: '#0F172A', accent: '#6366F1' } } } }, plugins: [] } satisfies Config
