// Single source of truth for build environment.
// NUXT_PUBLIC_APP_ENV is inlined at build time via `nuxt build --dotenv .env.<env>`.
// - 'production' -> debug tools off
// - 'staging'    -> debug tools on
// - unset        -> follow Vite DEV flag (on in `bun run dev`, off in any build)
const appEnv = (import.meta.env.NUXT_PUBLIC_APP_ENV as string | undefined) ?? ''

export const APP_ENV = appEnv || (import.meta.env.DEV ? 'development' : 'production')

export const isProductionBuild = APP_ENV === 'production'

export const isDebugEnabled = appEnv
  ? appEnv !== 'production'
  : Boolean(import.meta.env.DEV)
