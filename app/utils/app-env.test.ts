import { describe, expect, it } from 'vitest'
import { resolveAppEnv } from '~/utils/app-env'

describe('resolveAppEnv', () => {
  it('uses the injected build env', () => {
    expect(resolveAppEnv('production', false)).toBe('production')
    expect(resolveAppEnv('staging', false)).toBe('staging')
  })

  it('prefers the injected env over the dev flag', () => {
    expect(resolveAppEnv('staging', true)).toBe('staging')
    expect(resolveAppEnv('production', true)).toBe('production')
  })

  it('falls back to development on the dev server', () => {
    expect(resolveAppEnv(undefined, true)).toBe('development')
    expect(resolveAppEnv('', true)).toBe('development')
  })

  it('falls back to production for a build with no injected env', () => {
    expect(resolveAppEnv(undefined, false)).toBe('production')
    expect(resolveAppEnv('', false)).toBe('production')
  })
})

describe('debug gating', () => {
  const debugFor = (env: string) => resolveAppEnv(env, false) !== 'production'

  it('disables debug only in production', () => {
    expect(debugFor('production')).toBe(false)
    expect(debugFor('staging')).toBe(true)
    expect(debugFor('development')).toBe(true)
  })
})
