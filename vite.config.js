import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // enregistré à la main dans main.jsx, avec repli silencieux
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'favicon-32.png'],
      manifest: {
        name: 'Apprendre la guitare',
        short_name: 'Guitare',
        description: 'Accordeur, accords, rythme, oreille, chansons et journal de pratique pour apprendre la guitare.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0c0c0c',
        theme_color: '#050505',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        runtimeCaching: [
          {
            // baffles : gardés après leur premier usage, pour jouer hors connexion
            urlPattern: ({ url }) => url.pathname.includes('/ir/') && url.pathname.endsWith('.wav'),
            handler: 'CacheFirst',
            options: { cacheName: 'cab-irs', expiration: { maxEntries: 80 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // réverbs : idem
            urlPattern: ({ url }) => url.pathname.includes('/rev/') && url.pathname.endsWith('.wav'),
            handler: 'CacheFirst',
            options: { cacheName: 'reverbs', expiration: { maxEntries: 30 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  base: './',
});
