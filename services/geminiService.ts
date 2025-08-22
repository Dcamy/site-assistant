import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import type { ChatSession, Content } from '@google/generative-ai';

export interface ModelConfig {
  apiKey?: string;
  model?: string;
}

function normalizeKey(k?: string): string | undefined {
  if (!k) return undefined;
  const trimmed = String(k).trim();
  const unquoted = trimmed.replace(/^['"]|['"]$/g, '');
  return unquoted || undefined;
}

// Capture a value injected by Vite `define({ 'process.env.GEMINI_API_KEY': JSON.stringify(...) })`
// Using the exact token ensures replacement into a string literal at build time.
// Access via globalThis to avoid TypeScript complaining about Node globals in the browser.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const __KEY_FROM_DEFINE__: string | undefined = (() => {
  try {
    // When bundled for the browser, the literal string may be replaced at build time.
    // In dev it will be undefined; in build, it becomes a string.
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const maybe = (typeof globalThis !== 'undefined' ? (globalThis as any) : undefined)?.process?.env?.GEMINI_API_KEY as any
    return typeof maybe === 'string' ? maybe : undefined
  } catch {
    return undefined
  }
})()

function detectApiKeyFromEnvironment(): string | undefined {
  // Prefer build-time injected value if present
  const viaDefine = normalizeKey(__KEY_FROM_DEFINE__);
  if (viaDefine) return viaDefine;

  try {
    // Prefer Vite-style public env when available
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const viteKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY as string | undefined;
    const viaVite = normalizeKey(viteKey);
    if (viaVite) return viaVite;
  } catch {
    // ignore
  }

  try {
    // When index.html injects it on window
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const winKey = typeof window !== 'undefined' ? (window as any)?.GEMINI_API_KEY : undefined;
    const viaWindow = normalizeKey(winKey);
    if (viaWindow) return viaWindow;
  } catch {
    // ignore
  }

  try {
    // Bundlers may inline process.env values; access via globalThis for safety
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pEnv: any | undefined = (typeof globalThis !== 'undefined' ? (globalThis as any) : undefined)?.process?.env
    const fromProcess = normalizeKey(pEnv?.GEMINI_API_KEY || pEnv?.VITE_GEMINI_API_KEY)
    if (fromProcess) return fromProcess
  } catch {
    // ignore
  }

  try {
    // Custom window debug object from demo/index.html
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fromHint = typeof window !== 'undefined' ? (window as any)?.__SITE_ASSISTANT_ENV__?.fromImportMeta : undefined;
    const viaHint = normalizeKey(fromHint);
    if (viaHint) return viaHint;
  } catch {
    // ignore
  }

  try {
    // LocalStorage fallback for quick testing without env
    if (typeof window !== 'undefined') {
      const lsKey = window.localStorage.getItem('GEMINI_API_KEY') || window.localStorage.getItem('VITE_GEMINI_API_KEY');
      const viaLS = normalizeKey(lsKey || undefined);
      if (viaLS) return viaLS;
    }
  } catch {
    // ignore
  }

  try {
    // URL param fallback (?geminiKey=...) for quick demos
    if (typeof window !== 'undefined') {
      const u = new URL(window.location.href);
      const qp = u.searchParams.get('geminiKey') || u.searchParams.get('key');
      const viaQP = normalizeKey(qp || undefined);
      if (viaQP) return viaQP;
    }
  } catch {
    // ignore
  }

  return undefined;
}

export function createChatSessionStandalone(history: Content[], config: ModelConfig = {}): ChatSession {
  const apiKey = normalizeKey(config.apiKey) || detectApiKeyFromEnvironment();
  if (!apiKey) {
    // Best-effort diagnostics to aid setup
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const diags: any = {
        vite: undefined,
        window: undefined,
        process: undefined,
      };
      try { diags.vite = Boolean((import.meta as any)?.env?.VITE_GEMINI_API_KEY); } catch {}
      try { diags.window = typeof window !== 'undefined' ? Boolean((window as any)?.GEMINI_API_KEY) : false; } catch {}
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const pEnv: any | undefined = (typeof globalThis !== 'undefined' ? (globalThis as any) : undefined)?.process?.env
        diags.process = Boolean(pEnv?.GEMINI_API_KEY || pEnv?.VITE_GEMINI_API_KEY)
      } catch {}
      // eslint-disable-next-line no-console
      console.warn('[site-assistant] GEMINI_API_KEY not detected. Diagnostics:', diags);
    } catch {}
    throw new Error('GEMINI_API_KEY not set');
  }

  const ai = new GoogleGenerativeAI(apiKey);

  const tools: any = [{
    functionDeclarations: [
      {
        name: 'navigate_to_page',
        description: 'Navigates the user to a different page on the website.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: { path: { type: SchemaType.STRING, description: 'Path to navigate to' } },
          required: ['path']
        }
      },
      {
        name: 'open_content_section',
        description: 'Reveals a collapsible content section on a post page.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: { section: { type: SchemaType.STRING } },
          required: ['section']
        }
      },
      {
        name: 'site_search',
        description: 'Search the site index and return top matching chunks with deep links.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: { query: { type: SchemaType.STRING }, limit: { type: SchemaType.NUMBER, nullable: true } },
          required: ['query']
        }
      },
      {
        name: 'add_memory',
        description: 'Store a short user-provided fact or preference for later use. Use when the user asks to remember something.',
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            text: { type: SchemaType.STRING, description: 'The memory text to store verbatim' }
          },
          required: ['text']
        }
      }
    ]
  }];

  const model = ai.getGenerativeModel({
    model: config.model || 'gemini-2.5-flash',
    systemInstruction:
      `ROLE: Website assistant. Search the site index first, answer grounded in retrieved content, and navigate when helpful. When the user asks you to remember something, call add_memory with the exact text to store.`,
    tools,
  });

  // Ensure history starts with a user message per Gemini requirements
  const safeHistory = Array.isArray(history) && history.length > 0 && (history[0] as any)?.role === 'user'
    ? history
    : [];
  return model.startChat({ history: safeHistory });
}


