import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // autoUpdate: la app se actualiza sola al recargar — sin UI de prompt
      // que mantener (app personal, un solo usuario).
      registerType: 'autoUpdate',
      includeAssets: ['icons/*'],
      manifest: {
        name: 'bj-counter',
        short_name: 'BJ Counter',
        description: 'Card counting helper para Blackjack — uso personal',
        theme_color: '#0B1017',
        background_color: '#0B1017',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        lang: 'es-MX',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
    // Permite servir el preview a través de tunnels https (install de la PWA
    // en el device). Vite ≥5.4.12 rechaza hosts desconocidos con 403.
    allowedHosts: ['.trycloudflare.com', '.loca.lt'],
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
})
