export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  srcDir: 'app/',
  serverDir: 'server/',
  pages: true,

  components: [
    { path: '~/components', pathPrefix: false },
  ],

  css: ['~/assets/css/main.css'],

  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },

  runtimeConfig: {
    jwtSecret: '',
    encryptionKey: '',
    googleClientId: '',
    googleClientSecret: '',
    microsoftClientId: '',
    microsoftClientSecret: '',
    microsoftTenantId: 'common',
    vapidPublicKey: '',
    vapidPrivateKey: '',
    vapidEmail: '',
    public: {
      appUrl: 'http://localhost:3000',
      vapidPublicKey: '',
    },
  },

  app: {
    head: {
      title: 'UniCal',
      meta: [
        { name: 'description', content: 'Unified calendar aggregator' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
    },
  },

  nitro: {
    experimental: {
      tasks: true,
    },
  },
})
