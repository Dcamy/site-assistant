import React from 'react'
import { AssistantProvider, ChatWidget } from '../../index'
import { buildSiteIndexFromPosts } from '../../utils/siteIndex'
import { probeEnv } from './checkEnv'

const mockPosts = [
  {
    slug: 'welcome',
    title: 'Welcome to the Demo',
    excerpt: 'How to use the site assistant demo',
    content: 'This page explains how to try the assistant. Use the floating AI button to open the chat.',
  },
]

export default function App() {
  return (
    <div style={{ minHeight: '100vh', background: '#111827', color: '#e5e7eb' }}>
      <div style={{ position: 'fixed', top: 8, left: 8, background: '#f59e0b', color: '#111827', padding: '4px 8px', borderRadius: 6, zIndex: 2147483647 }}>
        Demo Loaded
      </div>
      <main style={{ padding: 24 }}>
        <h1 style={{ fontSize: 28, marginBottom: 12 }}>Site Assistant Demo</h1>
        <p>Try asking: "Search the site for demo" or "Remember that my name is Alex".</p>
      </main>

      <AssistantProvider
        getSiteIndex={() => buildSiteIndexFromPosts(mockPosts as any, (p: any) => `/${p.slug}`)}
        getPageContent={() => document.querySelector('main')?.textContent || ''}
        modelConfig={{
          apiKey: (() => {
            // Prefer Vite env, fall back to window injection, then process (if defined by bundler)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const vite = (import.meta as any)?.env?.VITE_GEMINI_API_KEY as string | undefined
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const win = typeof window !== 'undefined' ? (window as any)?.GEMINI_API_KEY : undefined
            // Avoid referencing Node globals directly; check via globalThis
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const g: any = typeof globalThis !== 'undefined' ? (globalThis as any) : undefined
            const pEnv = g?.process?.env as any | undefined
            const proc = (pEnv?.GEMINI_API_KEY || pEnv?.VITE_GEMINI_API_KEY) as string | undefined
            const key = vite || win || proc
            const { source, diagnostics } = (() => {
              const diags: any = { vite: Boolean(vite), window: Boolean(win), process: Boolean(proc) }
              const src = vite ? 'vite' : win ? 'window' : proc ? 'process' : 'none'
              return { source: src, diagnostics: diags }
            })()
            console.debug('[site-assistant] Key source (App):', source, diagnostics)
            return key
          })(),
        }}
      >
        <ChatWidget />
      </AssistantProvider>
    </div>
  )
}


