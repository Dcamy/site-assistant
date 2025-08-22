# Site Assistant Standalone

A drop‑in, client‑only React assistant you can copy into any app. No server required.

Features:

- In‑memory site index and search (no DB)
- Chat UI with function calling: `navigate_to_page`, `open_content_section`, `site_search`, `add_memory`
- Page‑context reading (current page `<main>` text)
- LocalStorage memory with simple retention

## How to use this in your own site

Recommended: copy this repo as a subdirectory in your project (do not nest your site inside this repo).

```
your-site/
  src/
    assistant/         <- copy the library folders/files here
      components/
      hooks/
      services/
      utils/
      index.ts
      types.ts
```

Install dependency in your site:

```
npm i @google/generative-ai
```

### Vite projects

1. Provide the API key in `.env` (Vite exposes variables prefixed with `VITE_`):

```
VITE_GEMINI_API_KEY=your_api_key_here
```

2. Use the provider and widget:

```tsx
// e.g. src/App.tsx
import { AssistantProvider, ChatWidget } from "./assistant";

export default function App() {
  return (
    <AssistantProvider
      modelConfig={{ apiKey: import.meta.env.VITE_GEMINI_API_KEY }}
    >
      {/* your app */}
      <ChatWidget />
    </AssistantProvider>
  );
}
```

Notes for Vite:

- You can also rely on auto‑detection (the library already checks `import.meta.env.VITE_GEMINI_API_KEY` and `window.GEMINI_API_KEY`). Passing `modelConfig.apiKey` is explicit and recommended.
- If you prefer injecting via `define`, map `process.env.GEMINI_API_KEY` to your Vite env in your own vite config.

### Next.js (App Router or Pages)

Use a client component and a public env var. Do not render the widget on the server.

```tsx
"use client";
import { AssistantProvider, ChatWidget } from "@/assistant";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AssistantProvider
      modelConfig={{ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY }}
    >
      {children}
      <ChatWidget />
    </AssistantProvider>
  );
}
```

`.env.local` in your Next.js app:

```
NEXT_PUBLIC_GEMINI_API_KEY=your_api_key_here
```

Notes for Next.js:

- The library is SSR‑safe (checks for `window` before use), but the chat UI should be mounted from a client component to avoid flashing/hydration issues.
- If you cannot use env at build time, you can pass `modelConfig.apiKey` from any runtime source (e.g., API call or user secret storage).

### Other bundlers/frameworks

- Works anywhere React 18+ runs in the browser. Provide the key via one of:
  - Pass `modelConfig.apiKey` to `AssistantProvider`
  - Expose on `window.GEMINI_API_KEY`
  - Ensure your bundler inlines a `process.env.GEMINI_API_KEY` (the library checks `globalThis.process.env` if present)

## Provider API (adapters)

```ts
type AssistantAdapters = {
  getSiteIndex?: () => Promise<SiteIndex> | SiteIndex;
  siteSearch?: (index: SiteIndex, query: string, limit?: number) => SearchHit[];
  navigate?: (path: string) => void;
  getPageContent?: () => string; // defaults to textContent of <main>
  modelConfig?: { apiKey?: string; model?: string }; // model defaults to 'gemini-2.5-flash'
};
```

Basic usage:

```tsx
<AssistantProvider
  getSiteIndex={() => myIndex}
  siteSearch={(index, q) => mySearch(index, q)}
  navigate={(path) => router.push(path)}
  getPageContent={() => document.querySelector("main")?.textContent || ""}
  modelConfig={{ apiKey: import.meta.env.VITE_GEMINI_API_KEY }}
>
  <ChatWidget />
</AssistantProvider>
```

Utilities included:

- `utils/siteIndex.ts` – helpers to build an index from your posts/pages
- `utils/siteSearch.ts` – default cosine‑like scoring over index chunks

## Memory

- The assistant stores small user notes in `localStorage` under the key `site-assistant-memories` (up to ~50 entries). Clear via UI “Clear” or manually clear localStorage.

## Security note

- This is a client‑only integration, intended for quick embed and prototyping. Putting an API key in the browser is acceptable for demos but not ideal for locked‑down production. For strict production needs, proxy the model call through your backend and pass a short‑lived token to the browser.

## Troubleshooting

- “Missing API key” in chat: ensure your env var is set (Vite: `VITE_GEMINI_API_KEY`, Next: `NEXT_PUBLIC_GEMINI_API_KEY`) and restart the dev server. The widget logs diagnostics to the console.
- Blank page: ensure the page has a `#root` element; the demo guards and logs an error if missing.
- First message must be from user: handled internally. We only send history to the model after the user types.
- Still stuck? Temporarily override by adding `?key=YOUR_KEY` to the URL or run in DevTools:
  `localStorage.setItem('VITE_GEMINI_API_KEY','YOUR_KEY'); location.reload();`

## Run the included demo (Vite)

This repo includes a minimal Vite demo so you can try the assistant quickly.

1. Create `demo/.env` with:

```
VITE_GEMINI_API_KEY=your_api_key_here
```

2. From `demo/`, install and start:

```
cd demo
npm i
npm run dev
```

Open the printed localhost URL and click the floating “AI” button.

## Compatibility

- React 18+
- Vite 4/5 (tested), Next.js 13/14/15 (client components)
- Other bundlers should work as long as they ship ES modules to the browser and you can provide an API key by one of the methods above.
