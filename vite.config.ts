import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './', // GitHub Pages serves the game from /lantern-watch/, so art paths in src are relative too
  plugins: [svelte()],
})
