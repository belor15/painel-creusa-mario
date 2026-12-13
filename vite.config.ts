import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import path from 'node:path'

export default defineConfig({
  base: './',
  resolve: { alias: { '#': path.resolve(import.meta.dirname, 'src') } },
  build: {
    rollupOptions: {
      // Duas páginas: o app da família (index.html) e a página aberta para amigos (noticias/).
      input: {
        index: path.resolve(import.meta.dirname, 'index.html'),
        noticias: path.resolve(import.meta.dirname, 'noticias/index.html'),
      },
    },
  },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: false }),
    tailwindcss(),
    viteReact(),
  ],
})
