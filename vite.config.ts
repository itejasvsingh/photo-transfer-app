import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.svg', 'pwa-192x192.svg', 'pwa-512x512.svg'],
      manifest: {
        name: 'Photo Transfer',
        short_name: 'PhotoTransfer',
        description: 'Transfer photos and videos from iPhone to external drive',
        theme_color: '#007AFF',
        background_color: '#FFFFFF',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: 'pwa-512x512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ],
        categories: ['utilities', 'productivity'],
        screenshots: [],
        shortcuts: [
          {
            name: 'Select Photos',
            short_name: 'Photos',
            description: 'Select photos and videos to transfer',
            url: '/?action=select',
            icons: [{ src: 'pwa-192x192.svg', sizes: '192x192' }]
          },
          {
            name: 'Connect Drive',
            short_name: 'Drive',
            description: 'Connect to external drive',
            url: '/?action=drive',
            icons: [{ src: 'pwa-192x192.svg', sizes: '192x192' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
  server: {
    port: 5173,
    host: true,
    https: false
  },
  build: {
    target: 'es2022',
    minify: 'esbuild'
  }
});