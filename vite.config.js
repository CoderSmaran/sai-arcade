import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' keeps every asset path relative, so the build works on any
// GitHub Pages repo name / subpath without extra configuration.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
