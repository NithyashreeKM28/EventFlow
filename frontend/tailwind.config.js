export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        violetSpot: '#6D5DF6',
        coralSpot: '#FF6B4A',
        ink: '#14111F',
        brand: {
          900: '#110B2E',
          800: '#1B1440',
          700: '#2A1B62',
          600: '#4330A8',
          500: '#6D5DF6',
          400: '#9B8CFF',
          300: '#C7BEFF',
        },
        accent: {
          600: '#E24C2A',
          500: '#FF6B4A',
          400: '#FF916F',
          200: '#FFD2C3',
        },
        teal: {
          700: '#0F6E56',
          600: '#12866A',
          500: '#18B892',
          200: '#BFF4E7',
        },
        champagne: {
          100: '#FFF8EA',
          200: '#F6E7C8',
          300: '#E7CFA1',
        },
        surface: {
          DEFAULT: '#FFF8EA',
          muted: '#F4EEFF',
          card: '#FFFFFF',
        },
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
      },
      boxShadow: {
        soft: '0 24px 80px rgba(20, 17, 31, 0.14)',
        card: '0 14px 36px -22px rgb(20 17 31 / 0.35), 0 2px 8px -4px rgb(20 17 31 / 0.12)',
        'card-hover': '0 28px 70px -28px rgb(20 17 31 / 0.45), 0 12px 28px -18px rgb(109 93 246 / 0.45)',
        'glow-brand': '0 0 0 4px rgb(109 93 246 / 0.16), 0 18px 42px -24px rgb(109 93 246 / 0.8)',
        'glow-coral': '0 0 0 4px rgb(255 107 74 / 0.15), 0 18px 42px -24px rgb(255 107 74 / 0.78)',
      },
    },
  },
  plugins: [],
}
