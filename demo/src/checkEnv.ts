export function probeEnv(): { key?: string; source: string; diagnostics: Record<string, any> } {
  const diags: Record<string, any> = {}
  // 1) Vite
  const vKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY as string | undefined
  diags.vite = Boolean(vKey)

  // 2) window (injected by index.html)
  const wKey = typeof window !== 'undefined' ? (window as any)?.GEMINI_API_KEY : undefined
  diags.window = Boolean(wKey)

  // 3) process.env (if present via define)
  let pKey: string | undefined
  try {
    // eslint-disable-next-line no-undef
    // @ts-ignore - process may not exist in browser
    pKey = typeof process !== 'undefined' ? (process as any)?.env?.GEMINI_API_KEY : undefined
  } catch {}
  diags.process = Boolean(pKey)

  const key = vKey || wKey || pKey
  const source = vKey ? 'vite' : wKey ? 'window' : pKey ? 'process' : 'none'
  return { key, source, diagnostics: diags }
}


