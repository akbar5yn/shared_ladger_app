import tailwindcss from "@tailwindcss/vite";

const isDev = process.env.NODE_ENV === 'development';

const APP_ENV = process.env.NUXT_PUBLIC_APP_ENV || (isDev ? 'development' : 'production');
const isProdBuild = APP_ENV === 'production';

const APP_NAME = process.env.NUXT_PUBLIC_APP_NAME || 'Shared Ledger';
const APP_SHORT_NAME = process.env.NUXT_PUBLIC_APP_NAME_SHORT || APP_NAME;
const APP_DESCRIPTION = process.env.NUXT_PUBLIC_APP_NAME_DESCRIPTION || 'this is my idea app for shared ledger';

export default defineNuxtConfig({
  ssr: false,
  image: {
    provider: 'none',
  },
  nitro: {
    preset: 'static',
    prerender: {
      // Debug page must not ship in a production build.
      ignore: isProdBuild ? ['/debug-log'] : [],
      crawlLinks: true,
    },
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  app: {
    head: {
      title: APP_NAME,
      meta: [
        { name: 'description', content: APP_DESCRIPTION },
        { name: 'theme-color', content: '#11192D' },
      ],
    }
  },
  css: [
    'assets/css/main.css',
    'assets/css/login_style.css'
  ],
  devServer: {
    host: '0.0.0.0', // <--- HOST HARUS DI SINI
    port: 3002,
  },
  vite: {
    server: {
      allowedHosts: true,
      fs: {
        // Pertahankan fs.allow di sini untuk mengizinkan ngrok
        allow: ['.'],
      },
      cors: {
        origin: '*', // Mengizinkan request dari semua origin
        methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
        preflightContinue: false,
        optionsSuccessStatus: 204
      }
    },
    // Production: buang log debug dari bundle, tapi tetap simpan console.error.
    esbuild: isProdBuild
      ? {
          pure: ['console.log', 'console.debug', 'console.info', 'console.warn'],
          drop: ['debugger'],
        }
      : {},
    // Nuxt does NOT inline `import.meta.env.NUXT_PUBLIC_*`; inject the build
    // environment as a literal so app/utils/app-env.ts can read it.
    define: {
      __APP_ENV__: JSON.stringify(APP_ENV),
    },
    plugins: [
      tailwindcss()
    ]
  },
  modules: [
    '@nuxt/eslint',
    '@nuxt/image',
    '@nuxt/ui',
    '@vite-pwa/nuxt',
    'nuxt-lottie',
    '@pinia/nuxt',
    'pinia-plugin-persistedstate/nuxt'
  ],
  pinia: {
    storesDirs: []
  },
  typescript: {
    typeCheck: true,
    strict: true,
  },
  pwa: {
    disable: true,
    base: '/',
    manifest: {
      name: APP_NAME,
      short_name: APP_SHORT_NAME,
      description: APP_DESCRIPTION,
      background_color: '#11192D',
      theme_color: '#11192D',
      display: 'standalone',
      icons: [
        {
          src: 'icons/icon_64x64.png',
          sizes: '64x64',
          type: 'image/png',
        },
        {
          src: 'icons/icon_120x120.png',
          sizes: '120x120',
          type: 'image/png',
        },
        {
          src: 'icons/icon_144x144.png',
          sizes: '144x144',
          type: 'image/png',
        },
        {
          src: 'icons/icon_152x152.png',
          sizes: '152x152',
          type: 'image/png',
        },
        {
          src: 'icons/icon_192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: 'icons/icon_384x384.png',
          sizes: '384x384',
          type: 'image/png',
        },
        {
          src: 'icons/icon_512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ]
    },
    registerType: "autoUpdate",
    workbox: {
      navigateFallback: '/',
      navigateFallbackDenylist: [
        /\/__/,
        /\/api\//,
      ],
    },
    devOptions: {
      enabled: true,
      type: "module"
    }
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:8000/api',
      appEnv: APP_ENV,
      appName: APP_NAME,
    },
  }

})