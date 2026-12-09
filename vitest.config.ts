import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // The suite covers the whole workflow, Simulation included (src/lib/features.ts).
    env: { NEXT_PUBLIC_SIMULATION: '1' },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname),
    },
  },
})
