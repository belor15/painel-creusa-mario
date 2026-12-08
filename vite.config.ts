import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import path from 'node:path'

export default defineConfig({
  base: './',
  resolve: { alias: { '#': path.resolve(import.meta.dirname, 'src') } },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: false }),
    tailwindcss(),
    viteReact(),
  ],
})
