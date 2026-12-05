import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import timelines from './scripts/vite-plugin-timelines.ts'

export default defineConfig({
  base: process.env.BASE_PATH ?? '/timeline/',
  plugins: [react(), timelines()],
})
