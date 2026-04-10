export default defineNuxtConfig({
  future: {
    compatibilityVersion: 4,
  },

  modules: [],
  devtools: { enabled: true },

  vite: {
    css: {
      preprocessorOptions: {
        scss: {},
      },
    },
  },

  typescript: {
    strict: true,
  },

  compatibilityDate: '2025-04-08',
})
