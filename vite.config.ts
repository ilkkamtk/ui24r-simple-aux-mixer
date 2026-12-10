import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages julkaisee osoitteeseen https://<käyttäjä>.github.io/<repo>/
const base = '/ui24r-simple-aux-mixer/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // Uusi versio otetaan käyttöön taustalla, ja se näkyy seuraavalla avauskerralla.
      // Sivua ei ladata uudelleen kesken käytön.
      registerType: 'autoUpdate',
      injectRegister: 'script',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Monitorimikseri',
        short_name: 'Monitori',
        description: 'Oman monitorimiksin säätö Soundcraft Ui24R -mikseristä',
        lang: 'fi',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#000000',
        background_color: '#000000',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Kaikki sovelluksen tiedostot välimuistiin, jotta se aukeaa ilman internetiä.
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
