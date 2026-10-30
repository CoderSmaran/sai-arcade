import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const page = (p) => fileURLToPath(new URL(p, import.meta.url))

// base: './' keeps every asset path relative, so the build works on any
// GitHub Pages repo name / subpath without extra configuration.
// Two pages: the React arcade (index.html) and the Three.js Seed Keeper (seed-keeper/index.html).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // Three.js alone is ~550 kB; that's expected for the 3D page.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: {
        main: page('./index.html'),
        seedKeeper: page('./seed-keeper/index.html'),
      },
    },
  },
})
