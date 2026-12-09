import type { Config } from 'tailwindcss'
export default { darkMode: 'class', content: ['./index.html','./src/**/*.{ts,tsx}'], theme: { extend: { colors: { host: { sidebar: '#0D4D40', accent: '#0F6E56', bg: '#F0FAF6' } } } }, plugins: [] } satisfies Config
