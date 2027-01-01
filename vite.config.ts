import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Unit tests sit beside the code. The tests in tests/ are run by Playwright.
  test: { include: ['src/**/*.test.ts'] },
})
