import fs from 'node:fs'
import path from 'node:path'
import url from 'node:url'

// Load env files manually (no dotenv dependency)
const __dirname = path.dirname(url.fileURLToPath(import.meta.url))
const demoDir = path.resolve(__dirname, '..')
const repoRoot = path.resolve(demoDir, '..')
const demoEnvPath = path.join(demoDir, '.env')
const rootEnvPath = path.join(repoRoot, '.env')

function parseEnvFile(p) {
  try {
    const file = fs.readFileSync(p, 'utf8')
    const lines = file.split(/\r?\n/)
    const entries = []
    const counts = {}
    for (const raw of lines) {
      const l = raw.trim()
      if (!l || l.startsWith('#')) continue
      const i = l.indexOf('=')
      if (i === -1) continue
      const k = l.slice(0, i)
      let v = l.slice(i + 1)
      const quoted = /^['\"].*['\"]$/.test(v)
      v = v.replace(/^["']|["']$/g, '')
      entries.push({ k, v, quoted })
      counts[k] = (counts[k] || 0) + 1
    }
    const obj = {}
    for (const { k, v } of entries) obj[k] = v // last one wins
    return { ok: true, path: p, entries, obj, counts }
  } catch {
    return { ok: false, path: p, entries: [], obj: {}, counts: {} }
  }
}

const demoEnv = parseEnvFile(demoEnvPath)
const rootEnv = parseEnvFile(rootEnvPath)

const chosen = demoEnv.obj.VITE_GEMINI_API_KEY || demoEnv.obj.GEMINI_API_KEY
const anyRoot = rootEnv.obj.VITE_GEMINI_API_KEY || rootEnv.obj.GEMINI_API_KEY

console.log('[check-env] demo/.env exists:', demoEnv.ok)
console.log('[check-env] root .env exists:', rootEnv.ok)
console.log('[check-env] demo VITE_GEMINI_API_KEY length:', chosen ? chosen.length : 0)
console.log('[check-env] starts with AIza:', chosen ? chosen.startsWith('AIza') : false)

if (rootEnv.ok && anyRoot) {
  console.log('[check-env] Notice: A root .env also defines a Gemini key. The demo only uses demo/.env at runtime.')
}

const dupKeys = Object.entries(demoEnv.counts).filter(([k, c]) => c > 1).map(([k]) => k)
if (dupKeys.length) {
  console.log('[check-env] Warning: Duplicate keys in demo/.env →', dupKeys.join(', '), '(last one wins)')
}

const quotedInDemo = demoEnv.entries.filter(e => (e.k === 'VITE_GEMINI_API_KEY' || e.k === 'GEMINI_API_KEY') && e.quoted)
if (quotedInDemo.length) {
  console.log('[check-env] Tip: Remove quotes in demo/.env. Use: VITE_GEMINI_API_KEY=your_key_here')
}

// What Vite will expose at runtime comes from VITE_* only
if (!demoEnv.obj.VITE_GEMINI_API_KEY) {
  console.log('[check-env] Missing VITE_GEMINI_API_KEY in demo/.env. Add: VITE_GEMINI_API_KEY=your_key_here (no quotes)')
  process.exit(1)
}

console.log('[check-env] OK: VITE_GEMINI_API_KEY is set in demo/.env. You can run: npm run dev')


