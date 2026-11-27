import { describe, expect, it, vi, afterEach } from 'vitest'

// app-env reads import.meta.env at module load, so each case needs a fresh import.
async function loadAppEnv(env: Record<string, unknown>) {
  vi.resetModules()
  vi.stubEnv('DEV', Boolean(env.DEV))
  vi.stubEnv('NUXT_PUBLIC_APP_ENV', (env.NUXT_PUBLIC_APP_ENV as string) ?? '')
  return import('~/utils/app-env')
}

describe('app-env', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('disables debug for a production build', async () => {
    const mod = await loadAppEnv({ NUXT_PUBLIC_APP_ENV: 'production', DEV: false })
    expect(mod.isProductionBuild).toBe(true)
    expect(mod.isDebugEnabled).toBe(false)
  })

  it('enables debug for a staging build', async () => {
    const mod = await loadAppEnv({ NUXT_PUBLIC_APP_ENV: 'staging', DEV: false })
    expect(mod.isProductionBuild).toBe(false)
    expect(mod.isDebugEnabled).toBe(true)
  })

  it('enables debug for local dev when env is unset', async () => {
    const mod = await loadAppEnv({ DEV: true })
    expect(mod.APP_ENV).toBe('development')
    expect(mod.isDebugEnabled).toBe(true)
  })

  it('defaults a build with no env to production', async () => {
    const mod = await loadAppEnv({ DEV: false })
    expect(mod.APP_ENV).toBe('production')
    expect(mod.isDebugEnabled).toBe(false)
  })
})
