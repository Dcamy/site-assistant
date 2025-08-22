// Minimal React type shims so the root library can type-check without installing React at the root.
// The demo app provides the actual runtime and full types; these stubs only satisfy the editor.

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export type FC<P = Record<string, any>> = (props: P & { children?: ReactNode }) => any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export type ReactNode = any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function createContext<T = any>(defaultValue?: T): any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function useContext<T = any>(ctx: any): T
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function useState<S = unknown>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function useEffect(effect: () => any, deps?: any[]): void
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function useCallback<T extends (...args: any[]) => any>(fn: T, deps?: any[]): T
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export function useRef<T = any>(initial?: T): { current: T }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const Fragment: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const StrictMode: any
  // Default export namespace for classic import style
  const React: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createElement: any
  }
  export default React
}

declare module 'react/jsx-runtime' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const jsx: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const jsxs: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const Fragment: any
}


