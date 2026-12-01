import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.ico',
        'apple-touch-icon.png',
        'icon.svg',
        'og-miau.jpg',
        'miau-push-sw.js',
      ],
      manifest: {
        id: '/',
        name: 'Miau — Bichinho Virtual com IA',
        short_name: 'Miau',
        description:
          'Cuide, brinque, personalize e converse por voz e texto com o Miau, seu bichinho virtual com inteligência artificial.',
        theme_color: '#6e45a5',
        background_color: '#e5d4ff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'pt-BR',
        categories: ['games', 'entertainment'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        importScripts: ['/miau-push-sw.js'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: [
          'index.html',
          'manifest.webmanifest',
          'icon.svg',
          'favicon.ico',
          'apple-touch-icon.png',
          'pwa-*.png',
          'og-miau.jpg',
          'assets/index-*.{js,css}',
          'assets/vendor-firebase-*.js',
          'assets/rolldown-runtime-*.js',
          'assets/preload-helper-*.js',
        ],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/live/],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/.*\.(?:js|css|wasm)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'miau-lazy-chunks-cache',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'vendor-firebase';
          }
          if (id.includes('/src/modules/')) {
            return 'miau-education';
          }
          return undefined;
        },
      },
    },
  },
  optimizeDeps: {
    entries: ['index.html', 'src/index.ts'],
    holdUntilCrawlEnd: false,
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    ws: false,
    watch: {
      ignored: ['**/.miau-data/**', '**/dist/**'],
    },
  },
});
