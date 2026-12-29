import { existsSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const localDemoDirectory = new URL('./fitness-media.local/', import.meta.url)

export default defineConfig(({ command }) => {
  const localDemoFiles = command === 'serve' && existsSync(localDemoDirectory)
    ? readdirSync(localDemoDirectory, { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.gif'))
      .map(entry => entry.name)
    : []

  return {
    plugins: [react()],
    define: { __FITNESS_LOCAL_DEMO_FILES__: JSON.stringify(localDemoFiles) },
  }
})
