import { describe, expect, it } from 'vitest'
import { resolveAppEnv } from '~/utils/app-env'

/**
 * Kontrak: `NUXT_PUBLIC_APP_ENV` adalah SATU-SATUNYA sumber kebenaran untuk
 * menentukan build production.
 *
 * `import.meta.env` dan `NODE_ENV` bisa berbeda antara SSR dan klien, serta
 * berbeda antara `nuxt dev` dan build statis. Menurunkannya ulang di tempat
 * lain berarti dua bagian aplikasi bisa tidak setuju apakah debug aktif —
 * `/debug-log` hidup di satu sisi dan mati di sisi lain.
 *
 * Jangan diubah menjadi pemeriksaan `NODE_ENV`: nilai itu tidak ikut ke bundle
 * Capacitor.
 */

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
