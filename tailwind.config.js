/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './components/**/*.{vue,js,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './app.vue',
    './nuxt.config.{js,ts}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.12)',
        card: '0 2px 24px rgba(0, 100, 146, 0.08)',
      },
      colors: {
  brand: {
    DEFAULT: '#006492',
    dark: '#004b6f',
    light: '#2d9cdb',
    container: '#cae6ff',
  },
  'on-brand': '#ffffff',
  surface: {
    DEFAULT: '#f7f9fb',
    card: '#ffffff',
    variant: '#e0e3e5',
  },
  'on-surface': '#191c1e',
  'on-surface-variant': '#3f4850',
  outline: {
    DEFAULT: '#6f7881',
    variant: '#bec7d1',
  },
  status: {
    pending: { DEFAULT: '#006492', bg: '#cae6ff' },
    taken: { DEFAULT: '#2d6a4f', bg: '#d8f3dc' },
    overdue: { DEFAULT: '#ba1a1a', bg: '#ffdad6' },
  },
  'app-error': {
    DEFAULT: '#ba1a1a',
    bg: '#ffdad6',
  },
}
    },
  },
  content: [
    './components/**/*.{vue,js,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './app.vue',
  ],
}
