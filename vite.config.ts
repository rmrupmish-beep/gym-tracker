import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Must match the GitHub repository name, because GitHub Pages serves the app
// from https://<username>.github.io/gym-tracker/
const base = '/gym-tracker/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // "prompt" without showing a prompt: a new version downloads in the
      // background and takes over once the app has been fully closed, so the
      // page never reloads in the middle of a workout.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      manifest: {
        id: base,
        start_url: base,
        scope: base,
        name: 'Gym Tracker',
        short_name: 'Gym',
        description: 'See what I did last time and log today in a few taps.',
        lang: 'en',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0d10',
        theme_color: '#0b0d10',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // The plugin adds the manifest and its icons to this list itself.
        globPatterns: ['**/*.{js,css,html,svg}', 'apple-touch-icon.png'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
})
