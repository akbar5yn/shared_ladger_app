import { apiFetch, unwrap } from './http'
import type { TCategory } from '~/types/ITransaction'

/**
 * Klasifikasi kategori: pokok (esensial) atau tidak.
 *
 * Ini yang membuat survival calculator bisa memisahkan "kebutuhan pokok" dari
 * "pengeluaran tidak wajib". Tanpa klasifikasi dari user, semua pengeluaran
 * dianggap variabel dan saran batas harian jadi terlalu longgar.
 *
 * Server mengembalikan SEMUA kategori dengan nilai awal (NEEDS) walau user
 * belum pernah mengonfigurasi apa pun — jadi UI tidak perlu tahu default-nya.
 */
export interface ICategoryConfig {
  category: TCategory
  isEssential: boolean
  // false = masih nilai awal, belum pernah diubah user.
  isConfigured: boolean
}

export const categoryConfigService = () => ({
  list(): Promise<ICategoryConfig[]> {
    return unwrap(apiFetch('/category-configs', { method: 'GET' }))
  },

  set(category: TCategory, isEssential: boolean) {
    return unwrap(
      apiFetch('/category-configs', {
        method: 'PATCH',
        body: { category, isEssential },
      }),
    )
  },

  reset() {
    return unwrap(apiFetch('/category-configs', { method: 'DELETE' }))
  },
})
