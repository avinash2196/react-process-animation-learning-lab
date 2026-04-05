/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Use jsdom to simulate a browser environment for React component tests.
    environment: 'jsdom',
    // Automatically import jest-dom matchers (e.g. toBeInTheDocument) in every test file.
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
})
