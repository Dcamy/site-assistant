import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const env = loadEnv(mode, __dirname, '')
  const keyForDefine = env.VITE_GEMINI_API_KEY || ''
  return {
    plugins: [react()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(keyForDefine),
    },
    server: {
      fs: {
        allow: [path.resolve(__dirname, '..')],
      },
    },
    resolve: {
      alias: {
        '@google/generative-ai': path.resolve(__dirname, 'node_modules/@google/generative-ai'),
      },
    },
  }
})


