// Single source of truth for build environment.
//
// IMPORTANT: `import.meta.env.NUXT_PUBLIC_*` is NOT inlined by Nuxt — it stays
// `undefined` at runtime (verified in the built bundle). The value is injected
// as a literal by `vite.define` in nuxt.config.ts instead.
//
// - 'production' -> debug tools off
// - 'staging'    -> debug tools on
// - 'development' (dev server) -> debug tools on
declare const __APP_ENV__: string | undefined

export function resolveAppEnv(injected: string | undefined, dev: boolean): string {
  if (injected) return injected
  return dev ? 'development' : 'production'
}

export const APP_ENV = resolveAppEnv(
  typeof __APP_ENV__ === 'undefined' ? undefined : __APP_ENV__,
  Boolean(import.meta.env.DEV),
)

export const isProductionBuild = APP_ENV === 'production'

export const isDebugEnabled = APP_ENV !== 'production'
