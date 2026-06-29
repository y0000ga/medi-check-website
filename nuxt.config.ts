export default defineNuxtConfig({
  ssr: true,
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@nuxtjs/tailwindcss', '@vueuse/nuxt'],
  css: ['~/assets/css/tailwind.css'],
  compatibilityDate: '2026-06-28',
  runtimeConfig: {
    public: {
      apiBaseUrl: '',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-TW' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#0f172a' },
      ],
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap'
        }
      ],
      title: 'Medi Check Frontend',
    },
  },
  typescript: {
    strict: true,
  },
})